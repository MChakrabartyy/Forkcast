# Limits

Keeps one visitor, or one kitchen, from using up the free plans.

**Where:** `src/server/gate.ts` counts in memory. `src/server/limits.ts` counts in Postgres. How much one kitchen may hold is `most` in `src/server/kitchens.ts`.

**Why there are two counters**
- The gate runs first and never touches the database, because every query keeps the database awake and uses its free hours. It allows 120 requests a minute from one address.
- Everything that has to survive a restart is counted in Postgres: requests for one kitchen, new kitchens, code tries, barcodes and recipe links. Several of these also have a daily total for everyone together.

The numbers are in the [README](../../README.md#keeping-it-free).

**Talks to:** the [database](database.md), for the second kind only.

**How it fails**
- Over a limit, the answer is a 429 with a sentence saying when to come back. The phone keeps the change and sends it later.
- The memory count starts again when the server restarts. The Postgres counts don't.
- A flood from many addresses at once can still use up a free day. The site then stops until midnight UTC, and nobody is billed.

See [Count twice](decisions/count-twice.md).
