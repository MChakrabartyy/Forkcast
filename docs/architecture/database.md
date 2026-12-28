# Database

Postgres, in three forms that run the same SQL.

**Where:** `src/server/db.ts` connects. `db/migrations` holds the tables, and `src/server/migrations.ts` applies them once each.

| Where Rusk runs | Database |
| --- | --- |
| A fresh checkout, and the tests | PGlite, which is Postgres compiled to run inside Node |
| Any host with `DATABASE_URL` | Postgres, through a small pool of connections |
| Cloudflare | Postgres, with one connection opened and closed for each request, because a Worker can't share one between requests |

**What is in it:** a `kitchens` row owns its keys, food, planned and cooked dinners, shopping list, outcomes, saved recipes and own recipes. Deleting the kitchen deletes all of them. Two tables belong to nobody: `products`, a 30-day copy of barcodes already looked up, and `rate_limits`.

**Talks to:** nothing. Everything that stores something comes here.

**How it fails:** if it can't be reached, kitchens can't be opened from a new phone and changes wait on the old ones. The website, the recipes and suggestions without a kitchen still work. The free database sleeps when nobody is using it, so the first request after a quiet spell is slower.
