import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { beforeAll, describe, expect, test } from 'vitest';
import { embedded, type Database } from '../src/server/db.ts';
import { issueKey } from '../src/server/keys.ts';
import { createKitchen } from '../src/server/kitchens.ts';
import { dayIn, serveMcp } from '../src/server/mcp.ts';
import { migrate } from '../src/server/migrations.ts';

let db: Database;
let key: string;
let session: string;
beforeAll(async () => {
  db = await embedded();
  await migrate(db);
  const id = await createKitchen(db, 'Test');
  key = await issueKey(db, id, 'api');
  session = await issueKey(db, id, 'session');
}, 30_000);

const address = 'http://localhost/mcp?tz=America/Phoenix';
async function connect(mode: 'legacy' | 'auto', token?: string) {
  const client = new Client({ name: 'test', version: '1' }, { versionNegotiation: { mode } });
  await client.connect(new StreamableHTTPClientTransport(new URL(address), {
    fetch: (url, init) => serveMcp(new Request(url, init), async () => db),
    requestInit: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  }));
  return client;
}
type Answer = Awaited<ReturnType<Client['callTool']>>;
const text = (answer: Answer) => (answer.content as { text: string }[])[0]!.text;

describe.each(['legacy', 'auto'] as const)('a real MCP client, %s protocol', mode => {
  test('gets the lookup tools without a key', async () => {
    const client = await connect(mode);
    const { tools } = await client.listTools();
    expect(tools.map(tool => tool.name).sort()).toEqual(['get_recipe', 'how_long_food_keeps', 'search_recipes', 'suggest_dinners']);
    const answer = JSON.parse(text(await client.callTool({ name: 'suggest_dinners', arguments: { foods: [{ name: 'spinach' }, { name: 'eggs' }] } })));
    expect(answer.suggestions.length).toBeGreaterThan(0);
    await client.close();
  });

  test('runs a kitchen with its API key', async () => {
    const client = await connect(mode, key);
    expect((await client.listTools()).tools).toHaveLength(12);
    await client.callTool({ name: 'add_food', arguments: { foods: [{ name: 'spinach' }] } });
    const kitchen = JSON.parse(text(await client.callTool({ name: 'view_kitchen', arguments: {} })));
    expect(kitchen.food[0].name).toBe('spinach');
    expect(kitchen.today).toBe(dayIn('America/Phoenix'));
    const missing = await client.callTool({ name: 'finish_food', arguments: { food: 'caviar', outcome: 'used' } });
    expect(missing.isError).toBe(true);
    await client.close();
  });
});

const list = (headers: Record<string, string>, url = address) => serveMcp(new Request(url, {
  method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers },
}), async () => db);

test('a wrong key, or a browser session used as one, is refused', async () => {
  expect((await list({ Authorization: 'Bearer rk_wrong' })).status).toBe(401);
  expect((await list({ Authorization: `Bearer ${session}` })).status).toBe(401);
  expect((await list({ Authorization: 'Basic abc' })).status).toBe(401);
});

test('a browser cookie opens nothing', async () => {
  const answer = await (await list({ Cookie: `rusk_session=${session}` })).text();
  expect(answer).toContain('suggest_dinners');
  expect(answer).not.toContain('view_kitchen');
});

test('the day follows the cook’s time zone', async () => {
  const dinnerTime = new Date('2026-12-27T02:00:00Z');
  expect(dayIn('America/Phoenix', dinnerTime)).toBe('2026-12-26');
  expect(dayIn(null, dinnerTime)).toBe('2026-12-27');
  expect((await list({}, 'http://localhost/mcp?tz=Nowhere')).status).toBe(400);
});
