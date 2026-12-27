// @ts-ignore Built by `npm run cloudflare`.
import site from '../.open-next/worker.js';
import { network } from '../src/server/visitor.ts';

interface Env {
  SERVER: { idFromName: (name: string) => unknown; get: (id: unknown, options: { locationHint: string }) => { fetch: (request: Request) => Promise<Response> } };
  VISITORS: { limit: (input: { key: string }) => Promise<{ success: boolean }> };
}

const refuse = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });

/**
 * Runs the whole site. The free plan stops an ordinary Worker after 10 ms of work, which picking dinners can pass.
 * A Durable Object may work for longer. There is only one, so a flood can't start more of them.
 */
export class Server {
  constructor(private state: { waitUntil: (work: Promise<unknown>) => void }, private env: Env) {}

  fetch(request: Request): Promise<Response> {
    return site.fetch(request, this.env, { waitUntil: (work: Promise<unknown>) => this.state.waitUntil(work), passThroughOnException() {} });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const visitor = network(request.headers.get('cf-connecting-ip') ?? 'unknown');
    if (/^\/(api|mcp)(\/|$)/.test(new URL(request.url).pathname) && !(await env.VISITORS.limit({ key: visitor })).success) {
      return refuse(429, 'too_many_requests', 'Too many requests. Wait a minute and try again.');
    }
    // Overwrites whatever the visitor sent, so the counters inside can believe it.
    const passed = new Request(request);
    passed.headers.set('x-rusk-visitor', visitor);
    try {
      return await env.SERVER.get(env.SERVER.idFromName('site'), { locationHint: 'wnam' }).fetch(passed);
    } catch (error) {
      console.error(error);
      return refuse(503, 'busy', 'Rusk is busy. Try again in a minute.');
    }
  },
};
