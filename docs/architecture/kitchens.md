# Kitchens

Everything one household has: its food, its week, its list, its recipes and what it cooked.

**Where:** `src/server/kitchens.ts`. `src/server/calendar.ts` turns a kitchen into a calendar feed.

**What to know**
- `snapshot` reads the whole kitchen in one query. The database is a network trip away, so seven queries would take seven times as long.
- Nearly every change takes a lock on the kitchen's row first, so two phones planning at the same moment can't leave a half-built list. Ticking or removing something on the list, and saving a recipe, touch only their own rows and skip it.
- The planned half of the shopping list is worked out again after each change to food or dinners. Ticks and removals are kept.

**Talks to**
- The [database](database.md), inside one transaction for each locked change.
- The [rules](rules.md), to fill the week, total the list and set use-by days.
- The [recipes and foods](catalogue.md), to look up what a planned dinner needs.

**How it fails:** a change that breaks a rule rolls back whole. A plan that points at a recipe no longer in the collection is left out quietly.
