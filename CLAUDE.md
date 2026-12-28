# Rusk

Rusk picks dinners that use up food before it goes off. Next.js 16, Postgres, plain CSS. It replaced the Forkcast prototype, which is in the git history. Read `README.md` for how it fits together.

## Rules
- Never claim more than the data supports. Use-by days are estimates, and a recipe with an unread ingredient never passes a diet or allergy filter.
- Rules live in `src/domain` as pure functions with relative `.ts` imports, because Node, the server and the browser all run them.
- Everything on a phone must work offline. A new change goes in `src/client/actions.ts` with both its request and its local effect, and must be safe to send twice.
- A color means a weekday and nothing else. Buttons and text stay black or white. Red is also used for food past its day. The top of the home page wears today's color, so buttons there swap to its two tones.
- Looks are written down in `DESIGN.md`. Change it together with `src/app/globals.css`.
- No stand-in pictures, invented recipes or generated photos.
- It must cost nothing to run. Ask before adding anything paid.
- Read `node_modules/next/dist/docs/` before writing Next.js code.

## Data
- `data/ingredients.json` is edited by hand. Storage times come from FoodKeeper, and `source: "Rusk"` marks our own estimates.
- `data/recipes.json` and `public/photos` are generated. Change `data/selection.json` or `src/domain/parse.ts`, then run `npm run import:recipes`.

## Before you finish
Run `npm run typecheck`, `npm test`, then `npm run build && npm run test:e2e`. Look at changed screens at 390×844 in light and dark.
