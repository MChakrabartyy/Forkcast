import { z } from 'zod';
import { addDays, isDay, type Day } from '../domain/dates.ts';
import { getDb, worker, type Database } from './db.ts';
import { ApiError } from './errors.ts';
import { findKitchen, type KeyKind } from './keys.ts';
import { snapshot } from './kitchens.ts';

export const sessionCookie = 'rusk_session';
type Params = Record<string, string>;
export interface RouteContext { params: Promise<Params> }

export interface Call {
  request: Request;
  url: URL;
  params: Params;
  db: Database;
  /** Today where the cook is, sent by the app because the server doesn't know the time zone. */
  today: Day;
}
export interface KitchenCall extends Call { kitchenId: string }

export function json(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
  return Response.json(body, { ...init, headers });
}

export const publicCache = { 'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=86400', 'Access-Control-Allow-Origin': '*' };

function readDay(request: Request): Day {
  const server = new Date().toISOString().slice(0, 10);
  const sent = request.headers.get('x-rusk-day');
  // No time zone is more than a day away from UTC.
  return sent && isDay(sent) && sent >= addDays(server, -1) && sent <= addDays(server, 1) ? sent : server;
}

export function readCookie(request: Request): string | null {
  return request.headers.get('cookie')?.split(/;\s*/).find(part => part.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1) || null;
}

function cookie(request: Request, value: string, age: number): string {
  const secure = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https' ? '; Secure' : '';
  return `${sessionCookie}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${secure}`;
}
export const startSession = (request: Request, key: string) => cookie(request, key, 400 * 86_400);
export const endSession = (request: Request) => cookie(request, '', 0);

/** The address the hosting proxy saw. Used only to count tries, never stored on a kitchen. */
export function caller(request: Request): string {
  // Cloudflare sets this one itself. Elsewhere a visitor could make it up.
  if (worker()) return request.headers.get('cf-connecting-ip') ?? 'unknown';
  return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
}

export async function body<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.infer<Schema>> {
  const text = await request.text();
  if (text.length > 100_000) throw new ApiError(413, 'too_large', 'That is more than Rusk can take at once.');
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(400, 'bad_json', 'The request body isn’t valid JSON.');
  }
  return schema.parse(data);
}

function failure(error: unknown): Response {
  if (error instanceof ApiError) return json({ error: { code: error.code, message: error.message } }, { status: error.status });
  if (error instanceof z.ZodError) {
    const issue = error.issues[0]!;
    const field = issue.path.join('.');
    return json({ error: { code: 'invalid', message: field ? `${field}: ${issue.message}` : issue.message, field: field || undefined } }, { status: 400 });
  }
  console.error(error);
  return json({ error: { code: 'server_error', message: 'Something broke on our side. Try again in a moment.' } }, { status: 500 });
}

export function open(work: (call: Omit<Call, 'db'>) => Promise<Response> | Response) {
  return async (request: Request, context: RouteContext): Promise<Response> => {
    try {
      return await work({ request, url: new URL(request.url), params: await context.params, today: readDay(request) });
    } catch (error) {
      return failure(error);
    }
  };
}

export function withDb(work: (call: Call) => Promise<Response>) {
  return open(async call => {
    const db = await getDb();
    try {
      return await work({ ...call, db });
    } finally {
      await db.close?.();
    }
  });
}

/** Signs the caller in by session cookie or `Authorization: Bearer` API key. */
export function inKitchen(work: (call: KitchenCall) => Promise<Response>, kinds: KeyKind[] = ['session', 'api']) {
  return withDb(async call => {
    const { request, db } = call;
    const bearer = request.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const key = bearer ?? readCookie(request);
    if (!bearer && key && request.method !== 'GET') {
      // The cookie travels on its own, so a change has to come from our own pages.
      const origin = request.headers.get('origin');
      const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
      if (origin && new URL(origin).host !== host) throw new ApiError(403, 'wrong_origin', 'That request came from another site.');
    }
    const kitchenId = key ? await findKitchen(db, key, bearer ? kinds.filter(kind => kind !== 'session') : kinds.filter(kind => kind === 'session')) : null;
    if (!kitchenId) throw new ApiError(401, 'no_kitchen', 'Open a kitchen first.');
    return work({ ...call, kitchenId });
  });
}

/** Runs a change, then answers with the whole kitchen so the app never has to guess what moved. */
export function changeKitchen(work: (call: KitchenCall) => Promise<unknown>) {
  return inKitchen(async call => {
    await work(call);
    return json(await snapshot(call.db, call.kitchenId, call.today));
  });
}
