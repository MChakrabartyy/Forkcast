# Front door

The first code that sees a request on Cloudflare. It turns floods away and hands the rest to the one place that runs the site.

**Where:** `cloudflare/worker.ts`, set up in `wrangler.jsonc`.

**What it does**
1. Works out who is calling from the address Cloudflare saw. An IPv6 home counts as one visitor (`src/server/visitor.ts`).
2. Counts `/api` and `/mcp` requests with Cloudflare's own counter and refuses the obvious floods.
3. Writes the visitor into a header, replacing anything the visitor sent under that name.
4. Passes the request to a single Durable Object, which runs Next.js.

Files such as scripts, icons and photos are served by Cloudflare before this code runs.

**Talks to**
- The [API](api.md) and the [MCP server](mcp-server.md), which both run inside that Durable Object.
- The [limits](limits.md), which count again exactly, because Cloudflare's counter lets a few extra through.

**How it fails:** if the Durable Object throws or is overloaded, the visitor gets a 503 that says to try again in a minute. There is no second copy to fall back on. [One Durable Object](decisions/one-durable-object.md) explains that trade.

On any other host this file isn't used, and Next.js answers directly.
