# Rusk

Rusk knows how long your food keeps and picks a dinner that uses it in time. It plans the week around what goes off first, writes the shopping list, and reads the recipe out one step at a time. It runs in the browser and installs to a phone's home screen. **[Open Rusk](https://rusk.maniishaachakraborty.workers.dev)**

It began as a prototype called Forkcast. That code is in this repository's history.

<p>
  <img src="public/phone/tonight.webp" width="240" alt="Tonight's dinner, with the food it uses up marked by day">
  <img src="public/phone/week.webp" width="240" alt="A week of planned dinners">
  <img src="public/phone/cook.webp" width="240" alt="Cook mode with a running timer">
</p>

On 1,000 simulated kitchens, a week planned by Rusk cooked 87% of the food that was due that week in time. Picking whatever used the most food, without looking at dates, managed 63%. `npm run measure` repeats it, and `scripts/measure.ts` says what it assumes.

The colors are day dots. Restaurant kitchens put a colored sticker on stored food, one color for each weekday, so anyone can see what to use first. The top of the home page wears today's. [DESIGN.md](DESIGN.md) has the rest of the look.

## Run it

You need Node 22 or newer. There is no database to install: without `DATABASE_URL`, Rusk runs Postgres inside Node and keeps its data in `.data/`.

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Checks the ranking, planning and storage rules, and the kitchen on an embedded Postgres |
| `npm run build && npm run test:e2e` | Walks through the app and website in Chromium |
| `npm run typecheck` | Checks types |
| `npm run measure` | Repeats the simulation above, in about a minute |
| `npm run map` | Redraws the map below from the architecture notes |
| `npm run db:migrate` | Applies `db/migrations` to `DATABASE_URL` |
| `npm run import:recipes -- <folder>` | Rebuilds the recipes from a checkout of Public Domain Recipes |

## How it fits together

<a href="docs/architecture/README.md"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/map-dark.svg">
  <img src="docs/architecture/map-light.svg" alt="A graph of Rusk's parts and the decisions behind them. The API and the rules have the most links.">
</picture></a>

Each dot is a note in [docs/architecture](docs/architecture/README.md), and each line is a link between two of them. The folder also opens as an Obsidian vault.

- [Flows](docs/architecture/flows.md) follows three requests from the phone to the database and back.
- [Security](docs/architecture/security.md) says what is trusted, and why a visitor can't run up a bill.
- [One set of rules](docs/architecture/decisions/one-set-of-rules.md), [No model inside](docs/architecture/decisions/no-model-inside.md) and five more notes give the reasons, with what each choice cost.

## Put it online

Any host that runs Next.js and Postgres will do. Set `DATABASE_URL` to a Postgres database and `SITE_URL` to the address people will use, then run `npm run release`, which applies the migrations and builds.

For Cloudflare Workers, apply the migrations with `npm run db:migrate`, build with `npm run cloudflare` and deploy with `npx opennextjs-cloudflare deploy`. `wrangler.jsonc` holds the settings, and `DATABASE_URL` is a Worker secret. A small Worker (`cloudflare/worker.ts`) turns floods away and passes everything else to one Durable Object that runs the site, because the free plan stops an ordinary Worker after 10 ms of work.

## Keeping it free

Nothing in Rusk calls a paid service. On the free plans of Cloudflare and Neon, reaching a limit stops the site until the limit resets and never sends a bill, as long as neither account is upgraded. These limits make that hard to reach:

- 120 requests a minute from one address, checked before the database wakes. Cloudflare's own counter turns most of a flood away and lets a few extra through, so the server counts again, exactly. The counters below live in Postgres.
- 600 requests every 15 minutes for one kitchen.
- 20 new kitchens a day from one address, and 300 a day from everyone together.
- 60 barcodes every 15 minutes from one address, and 2,000 new ones a day from everyone together.
- 20 recipe links read an hour for one kitchen, and 1,000 a day from everyone together. A page is read up to 3 MB, and private network addresses are refused as the connection opens.
- 500 foods, 300 things to buy, 100 recipes of its own (300,000 characters in all), 10 API keys and 30 signed-in phones for one kitchen. Request bodies stop at 100 KB.
- A key that can't be real is refused without asking the database, and `/api/v1/health` never touches it.

`src/server/gate.ts` and `src/server/limits.ts` do the counting. A flood from many addresses can still use up a free day, which takes the site down until midnight UTC but costs nothing.

## Known limits

- Some sites refuse to let Rusk read a recipe link. Copying the text in always works.
- Use-by days are estimates from the short end of each storage range.
- 25 of the 209 recipes have an ingredient line Rusk can't read. They never show up for anyone who has set a diet or something to avoid.
- Rusk knows whether you have a food, not how much. Half an onion counts as onions.
- It doesn't send notifications. The calendar link can remind you instead.

## Credits

- Recipes and photos: [Public Domain Recipes](https://github.com/ronaldl29/public-domain-recipes), under the Unlicense.
- Storage times: [FoodKeeper](https://www.foodsafety.gov/keep-food-safe/foodkeeper-app), by the USDA, Cornell University and the Food Marketing Institute.
- Barcodes: [Open Food Facts](https://world.openfoodfacts.org), under the Open Database License.
- Type: [Archivo](https://fonts.google.com/specimen/Archivo), under the SIL Open Font License.
