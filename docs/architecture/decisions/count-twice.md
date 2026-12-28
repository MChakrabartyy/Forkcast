# Count twice

**Context:** floods have to be stopped before they reach the database, because each query uses its free hours. Cloudflare's own counter looked enough. In a test with a limit of 120, it let 137 of 200 quick requests through.

**Choice:** keep it as the first door, and count again in memory where the site runs. In the same test the second count let exactly 120 through. Counts that must outlive a restart are kept in Postgres. All three are described in [limits](../limits.md).

**Rejected**
- Only Cloudflare's counter. It isn't exact, and isn't meant to be.
- Only Postgres. Turning a visitor away would wake the thing being protected.

**Cost:** the same number is written in two places, `wrangler.jsonc` and `src/server/gate.ts`. On a host that runs several copies of Rusk, each copy counts for itself.
