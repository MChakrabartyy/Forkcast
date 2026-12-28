# Website

Explains Rusk to someone who hasn't used it, and lets them try it before opening a kitchen.

**Where:** `src/app/page.tsx` and its neighbours (`how`, `keeps`, `recipes`, `install`, `developers`, `about`), with the shared frame in `src/site/shell.tsx`. The box to try it is `src/site/try.tsx`, and the example fridge on two pages is planned for real in `src/site/example.ts`. The look is described in `DESIGN.md`.

**Talks to**
- The [API](api.md), only from the box to try it. Nothing typed there is stored.
- The [recipes and foods](catalogue.md) and the [rules](rules.md), while the site is being built. The pages are finished files after that.

**Which day it is:** the pages are built once, so they can't know. The home page takes its color from the visitor's clock before it is painted, and asks for a fresh answer when the built one is from another day.

**How it fails:** the pages don't need the database, so they still open when it is down. The box to try it needs the server, but not the database either.
