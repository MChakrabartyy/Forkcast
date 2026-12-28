# API

The way in for the phone app, the website and anyone's own scripts.

**Where:** the routes are in `src/app/api/v1`. `src/server/http.ts` does what they share: counting, signing in, reading the body, and turning errors into answers. `src/server/schemas.ts` says what each request may contain.

**What every request passes through**
1. The count for its address, in memory.
2. A look at the shape of its key, so a made-up one never wakes the database.
3. The key itself, and the count for that kitchen.
4. For a cookie, a check that a change came from Rusk's own pages.
5. The schema for its body, which can't be over 100 KB.

A change answers with the whole kitchen. `/api/v1/openapi.json` is generated from the same schemas (`src/server/reference.ts`), so the description can't fall behind the checks.

**Talks to**
- [Keys](keys.md) and [limits](limits.md) before any work is done.
- [Kitchens](kitchens.md) for everything that is stored.
- [Recipe links](recipe-links.md) and [barcodes](barcodes.md), the only two that call another site.
- The [rules](rules.md) and the [recipes and foods](catalogue.md), for suggestions that need no kitchen.

**How it fails:** every error is JSON with a code and a sentence a person can act on. An unexpected one is logged and answered with a plain 500 that gives nothing away.
