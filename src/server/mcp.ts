import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { ZodError } from 'zod';
import type { Day } from '../domain/dates.ts';
import type { Database } from './db.ts';
import { ApiError } from './errors.ts';
import { gate } from './gate.ts';
import { caller, openKitchen, readText } from './http.ts';
import { possible } from './keys.ts';
import { siteUrl } from './site.ts';
import { tools, type ToolCall } from './tools.ts';

const about = `Rusk picks dinners that use up food before it goes off. Use-by days are estimates and never proof that food is safe. Allergens are read from ingredient lists and can be incomplete.`;

/** Today where the cook is. An assistant can't tell us, so its address carries the time zone. */
export function dayIn(zone: string | null, now = new Date()): Day {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: zone ?? 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    throw new ApiError(400, 'bad_time_zone', 'Use a time zone name such as America/Phoenix for tz.');
  }
}

function explain(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof ZodError) return error.issues[0]!.message;
  console.error(error);
  return 'Something broke on our side. Try again in a moment.';
}

/** Anyone gets the lookup tools. The kitchen tools are only listed for someone holding that kitchen's API key. */
function build(call: Partial<ToolCall> & { today: Day }): McpServer {
  const server = new McpServer({ name: 'rusk', title: 'Rusk', version: '2.0.0', websiteUrl: siteUrl }, { instructions: about });
  for (const tool of tools) {
    if (tool.kitchen && !call.kitchenId) continue;
    server.registerTool(tool.name, {
      title: tool.title, description: tool.description, inputSchema: tool.input,
      annotations: { readOnlyHint: tool.reads, destructiveHint: tool.destroys ?? false, openWorldHint: false },
    }, async input => {
      try {
        return { content: [{ type: 'text' as const, text: JSON.stringify(await tool.run(input, call as ToolCall)) }] };
      } catch (error) {
        return { isError: true, content: [{ type: 'text' as const, text: explain(error) }] };
      }
    });
  }
  return server;
}

const refuse = (error: ApiError) => Response.json({ error: { code: error.code, message: error.message } }, {
  status: error.status, headers: { 'Cache-Control': 'no-store', ...(error.status === 401 && { 'WWW-Authenticate': 'Bearer' }) },
});

/** Only a bearer key opens a kitchen here. The browser's cookie is ignored, so another site can't ride on it. */
export async function serveMcp(request: Request, getDb: () => Promise<Database>): Promise<Response> {
  let db: Database | undefined;
  try {
    gate(caller(request));
    const today = dayIn(new URL(request.url).searchParams.get('tz'));
    const header = request.headers.get('authorization');
    let parsedBody: unknown;
    if (request.method === 'POST') {
      try {
        parsedBody = JSON.parse(await readText(request));
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(400, 'bad_json', 'The request body isn’t valid JSON.');
      }
      // One request is one call. A batch would slip hundreds past the limits.
      if (Array.isArray(parsedBody)) throw new ApiError(400, 'no_batches', 'Send one MCP message at a time.');
    }
    let call: Partial<ToolCall> & { today: Day } = { today };
    if (header) {
      const key = header.match(/^Bearer\s+(\S+)$/i)?.[1];
      const closed = new ApiError(401, 'no_kitchen', 'That API key doesn’t open a kitchen. Make one in Rusk, under Settings.');
      if (!key || !possible(key, ['api'])) throw closed;
      db = await getDb();
      const kitchenId = await openKitchen(db, key, ['api']);
      if (!kitchenId) throw closed;
      call = { today, db, kitchenId };
    }
    const handler = createMcpHandler(() => build(call), { onerror: error => console.error('MCP:', error.message) });
    const response = await handler.fetch(request, parsedBody === undefined ? undefined : { parsedBody });
    // The older protocol streams, so tools can still be running here. Wait for them before the connection closes.
    return db?.close ? new Response(await response.text(), response) : response;
  } catch (error) {
    if (error instanceof ApiError) return refuse(error);
    console.error(error);
    return refuse(new ApiError(500, 'server_error', 'Something broke on our side. Try again in a moment.'));
  } finally {
    await db?.close?.();
  }
}
