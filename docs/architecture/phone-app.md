# Phone app

What a cook uses every day: tonight's dinner, the kitchen, the week, the shopping list, recipes and cook mode. It is a web app that installs to the home screen.

**Where:** `src/client`, started by `src/app/app/page.tsx`. Next.js serves one page for every address under `/app`, and `src/client/route.tsx` picks the screen in the browser.

**Talks to**
- The [offline queue](offline-queue.md) for everything it shows and every change it makes. Only a few things that need the server anyway, such as a barcode or a new API key, go around it.
- The [rules](rules.md), which run in the browser too, so tonight's dinner is still worked out with no signal.

**How it fails**
- With no signal it keeps working from its saved copy and says that it's offline.
- Barcode lookup, reading a recipe link, filling the week, invites and API keys need the server. They say so instead of pretending.
- The very first visit needs a connection.
