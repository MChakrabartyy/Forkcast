# Website

Explains Rusk to someone who hasn't used it, and lets them try it before opening a kitchen.

**Where:** `src/app/page.tsx` and its neighbours (`how`, `keeps`, `recipes`, `install`, `developers`, `about`), with the shared frame in `src/site/shell.tsx`. The box to try it is `src/site/try.tsx`.

**Talks to**
- The [API](api.md), only from the box to try it. Nothing typed there is stored.
- The [recipes and foods](catalogue.md) and the [rules](rules.md), while the site is being built. The pages are finished files after that.

**How it fails:** the pages don't need the database, so they still open when it is down. The box to try it needs the server, but not the database either.
