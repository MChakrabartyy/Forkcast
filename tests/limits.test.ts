import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { embedded, type Database } from '../src/server/db.ts';
import { readText } from '../src/server/http.ts';
import { findKitchen, issueKey, possible } from '../src/server/keys.ts';
import * as kitchens from '../src/server/kitchens.ts';
import { serveMcp } from '../src/server/mcp.ts';
import { migrate } from '../src/server/migrations.ts';
import { network } from '../src/server/visitor.ts';
import entry from '../cloudflare/worker.ts';
import { GET as calendar } from '../src/app/api/v1/calendar/[feed]/route.ts';
import { GET as health } from '../src/app/api/v1/health/route.ts';
import { GET as kitchen } from '../src/app/api/v1/kitchen/route.ts';
import { POST as create } from '../src/app/api/v1/kitchens/route.ts';
import { GET as product } from '../src/app/api/v1/products/[barcode]/route.ts';
import { POST as suggest } from '../src/app/api/v1/suggestions/route.ts';

vi.mock('../.open-next/worker.js', () => ({ default: {} }));

const today = '2026-12-24';
const store = globalThis as typeof globalThis & { ruskDatabase?: Promise<Database> };
const context = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) });
let db: Database;
let next = 0;
/** Every test comes from its own address, so they don't use up each other's limits. */
const visitor = () => `10.0.${++next >> 8}.${next & 255}`;
const ask = (path: string, address: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, { ...init, headers: { 'x-real-ip': address, ...init.headers as Record<string, string> } });
const foods = (count: number) => Array.from({ length: count }, () => ({ id: randomUUID(), name: 'Milk' }));

beforeAll(async () => {
  db = await embedded();
  await migrate(db);
  store.ruskDatabase = Promise.resolve(db);
}, 30_000);
afterEach(() => { store.ruskDatabase = Promise.resolve(db); vi.unstubAllGlobals(); });

/** Any use of the database fails the test. */
function sleepingDatabase() {
  const touched = vi.fn(() => { throw new Error('The database was woken.'); });
  store.ruskDatabase = { then: touched } as unknown as Promise<Database>;
  return touched;
}

describe('the database stays asleep', () => {
  test('for health checks and made-up keys', async () => {
    const touched = sleepingDatabase();
    const from = visitor();
    const bearer = { headers: { Authorization: 'Bearer rk_guess' } };
    expect((await health(ask('/api/v1/health', from), context())).status).toBe(200);
    expect((await kitchen(ask('/api/v1/kitchen', from), context())).status).toBe(401);
    expect((await kitchen(ask('/api/v1/kitchen', from, bearer), context())).status).toBe(401);
    expect((await kitchen(ask('/api/v1/kitchen', from, { headers: { cookie: 'rusk_session=guess' } }), context())).status).toBe(401);
    expect((await calendar(ask('/api/v1/calendar/guess.ics', from), context({ feed: 'guess.ics' }))).status).toBe(404);
    const getDb = vi.fn(async () => db);
    expect((await serveMcp(ask('/mcp', from, { method: 'POST', body: '{}', ...bearer }), getDb)).status).toBe(401);
    expect(getDb).not.toHaveBeenCalled();
    expect(touched).not.toHaveBeenCalled();
  });

  test('for everyone over the request limit, even with keys that look real', async () => {
    const from = visitor();
    const headers = { Authorization: `Bearer rk_${'a'.repeat(43)}` };
    for (let index = 0; index < 120; index++) await health(ask('/api/v1/health', from), context());
    const touched = sleepingDatabase();
    const getDb = vi.fn(async () => db);
    expect((await kitchen(ask('/api/v1/kitchen', from, { headers }), context())).status).toBe(429);
    expect((await serveMcp(ask('/mcp', from, { method: 'POST', body: '{}', headers }), getDb)).status).toBe(429);
    expect((await suggest(ask('/api/v1/suggestions', from, { method: 'POST', body: '{}' }), context())).status).toBe(429);
    expect((await health(ask('/api/v1/health', from), context())).status).toBe(429);
    expect((await health(ask('/api/v1/health', visitor()), context())).status).toBe(200);
    expect(getDb).not.toHaveBeenCalled();
    expect(touched).not.toHaveBeenCalled();
  });
});

test('every real key passes the shape check', async () => {
  const id = await kitchens.createKitchen(db, 'Test');
  for (const kind of ['session', 'api', 'feed', 'invite', 'recovery'] as const) {
    const key = await issueKey(db, id, kind);
    expect(possible(key, [kind])).toBe(true);
    expect(await findKitchen(db, key, [kind])).toBe(id);
  }
});

test('one kitchen gets 600 requests in 15 minutes, whatever address they come from', async () => {
  const id = await kitchens.createKitchen(db, 'Test');
  const headers = { Authorization: `Bearer ${await issueKey(db, id, 'api')}` };
  expect((await kitchen(ask('/api/v1/kitchen', visitor(), { headers }), context())).status).toBe(200);
  await db.query('update rate_limits set hits = 600 where bucket = $1', [`kitchen:${id}`]);
  expect((await kitchen(ask('/api/v1/kitchen', visitor(), { headers }), context())).status).toBe(429);
  const call = ask('/mcp', visitor(), { method: 'POST', body: '{}', headers });
  expect((await serveMcp(call, async () => db)).status).toBe(429);
});

test('new kitchens stop at 20 a day from one address and 300 from everyone', async () => {
  const from = visitor();
  const post = (address: string) => create(ask('/api/v1/kitchens', address, { method: 'POST', body: JSON.stringify({ name: 'Test' }) }), context());
  for (let index = 0; index < 20; index++) expect((await post(from)).status).toBe(201);
  expect((await post(from)).status).toBe(429);
  expect((await post(visitor())).status).toBe(201);
  // The refused try must not count against everyone else.
  const [row] = await db.query<{ hits: number }>(`select hits from rate_limits where bucket = 'create:everyone'`);
  expect(row!.hits).toBe(21);
  await db.query(`update rate_limits set hits = 300 where bucket = 'create:everyone'`);
  const before = await db.query('select id from kitchens');
  expect((await post(visitor())).status).toBe(429);
  expect(await db.query('select id from kitchens')).toHaveLength(before.length);
});

test('Open Food Facts is asked at most 2,000 times a day', async () => {
  const outside = vi.fn(async () => Response.json({ status: 0 }));
  vi.stubGlobal('fetch', outside);
  await product(ask('/api/v1/products/3017620422003', visitor()), context({ barcode: '3017620422003' }));
  expect(outside).toHaveBeenCalledTimes(1);
  await db.query(`update rate_limits set hits = 2000 where bucket = 'product:everyone'`);
  const refused = await product(ask('/api/v1/products/5449000000996', visitor()), context({ barcode: '5449000000996' }));
  expect(refused.status).toBe(429);
  expect(outside).toHaveBeenCalledTimes(1);
});

describe('a full kitchen', () => {
  test('holds 500 foods, keeps what it has and can still be emptied', async () => {
    const id = await kitchens.createKitchen(db, 'Test');
    const first = foods(500);
    await kitchens.addFood(db, id, today, first);
    await expect(kitchens.addFood(db, id, today, foods(1))).rejects.toMatchObject({ status: 409 });
    // A phone that sends the same change again is not refused.
    await kitchens.addFood(db, id, today, [first[0]!]);
    expect((await kitchens.snapshot(db, id, today)).pantry).toHaveLength(500);
    await kitchens.removeFood(db, id, today, first[0]!.id, 'used');
    await kitchens.addFood(db, id, today, foods(1));
  }, 30_000);

  test('holds 300 things to buy', async () => {
    const id = await kitchens.createKitchen(db, 'Test');
    for (const item of foods(300)) await kitchens.addGrocery(db, id, item);
    await expect(kitchens.addGrocery(db, id, foods(1)[0]!)).rejects.toMatchObject({ status: 409 });
    expect((await kitchens.snapshot(db, id, today)).groceries).toHaveLength(300);
  }, 30_000);

  test('holds 10 API keys, 30 phones and 20 dinners a day', async () => {
    const id = await kitchens.createKitchen(db, 'Test');
    for (let index = 0; index < 10; index++) await issueKey(db, id, 'api');
    await expect(issueKey(db, id, 'api')).rejects.toMatchObject({ status: 409 });
    const oldest = await issueKey(db, id, 'session');
    for (let index = 0; index < 30; index++) await issueKey(db, id, 'session');
    expect(await db.query(`select id from access_keys where kitchen_id = $1 and kind = 'session'`, [id])).toHaveLength(30);
    expect(await findKitchen(db, oldest, ['session'])).toBeNull();
    const [recipe] = (await import('../src/server/book.ts')).recipes;
    for (let index = 0; index < 20; index++) await kitchens.markCooked(db, id, today, { recipeId: recipe!.id, finished: [] });
    await expect(kitchens.markCooked(db, id, today, { recipeId: recipe!.id, finished: [] })).rejects.toMatchObject({ status: 409 });
    await expect(kitchens.planMeal(db, id, today, '2099-01-01', recipe!.id)).rejects.toMatchObject({ status: 400 });
  });
});

test('a huge body is dropped before it is read to the end', async () => {
  let sent = 0;
  const endless = new ReadableStream<Uint8Array>({ pull: stream => { sent++; stream.enqueue(new Uint8Array(10_000)); } });
  const request = new Request('http://localhost/', { method: 'POST', body: endless, duplex: 'half' } as RequestInit);
  await expect(readText(request)).rejects.toMatchObject({ status: 413 });
  expect(sent).toBeLessThan(20);
});

test('MCP refuses batches', async () => {
  const call = ask('/mcp', visitor(), { method: 'POST', body: '[{},{}]' });
  expect((await serveMcp(call, async () => db)).status).toBe(400);
});

test('one IPv6 home counts as one visitor', () => {
  expect(network('2001:db8:1:2:aaaa::1')).toBe(network('2001:0db8:0001:0002:bbbb:1:2:3'));
  expect(network('2001:db8:1:3::1')).not.toBe(network('2001:db8:1:2::1'));
  expect(network('::1')).toBe('0:0:0:0');
  expect(network('203.0.113.9')).toBe('203.0.113.9');
});

describe('on Cloudflare', () => {
  const visitors = { limit: vi.fn(async () => ({ success: true })) };
  const inside = vi.fn(async (request: Request) => new Response(request.headers.get('x-rusk-visitor')));
  const env = { VISITORS: visitors, SERVER: { idFromName: () => 'site', get: () => ({ fetch: inside }) } };
  const faked = { headers: { 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '2.2.2.2', 'x-rusk-visitor': '1.1.1.1' } };
  beforeEach(() => { visitors.limit.mockClear(); inside.mockClear(); });

  test('only the address Cloudflare saw is believed', async () => {
    expect(await (await entry.fetch(ask('/api/v1/kitchen', '3.3.3.3', faked), env)).text()).toBe('203.0.113.9');
    expect(visitors.limit).toHaveBeenCalledWith({ key: '203.0.113.9' });
  });

  test('a flood of API or MCP calls stops before the server starts', async () => {
    visitors.limit.mockResolvedValue({ success: false });
    for (const path of ['/api/v1/health', '/mcp', '/mcp?tz=UTC']) expect((await entry.fetch(ask(path, '3.3.3.3', faked), env)).status).toBe(429);
    expect(inside).not.toHaveBeenCalled();
    visitors.limit.mockResolvedValue({ success: true });
  });

  test('a server that fails gives an answer the phone will retry', async () => {
    inside.mockRejectedValueOnce(new Error('overloaded'));
    expect((await entry.fetch(ask('/api/v1/kitchen', '3.3.3.3', faked), env)).status).toBe(503);
  });

  test('the server counts again on Cloudflare, where the outer counter lets extra through', async () => {
    const symbol = Symbol.for('__cloudflare-context__');
    const host = globalThis as { [key: symbol]: unknown };
    host[symbol] = { env: {} };
    try {
      const codes = [];
      for (let index = 0; index < 125; index += 1) codes.push((await health(ask('/api/v1/health', '1.1.1.1', { headers: { 'x-rusk-visitor': '203.0.113.77' } }), context())).status);
      expect(codes.filter(code => code === 200)).toHaveLength(120);
    } finally {
      delete host[symbol];
    }
  });
});
