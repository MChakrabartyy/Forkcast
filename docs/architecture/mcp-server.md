# MCP server

Lets an AI assistant use Rusk: look in the kitchen, suggest a dinner, plan the week, fill the shopping list.

**Where:** `src/app/mcp/route.ts` and `src/server/mcp.ts`. The 14 tools are in `src/server/tools.ts`.

**Who gets what**
- Anyone gets four tools that only look things up: suggest dinners from a list of foods, search recipes, read one, and say how long a food keeps.
- Someone holding a kitchen's API key also gets the ten that read or change that kitchen. Without a key they aren't even listed.

**Talks to**
- [Keys](keys.md) and [limits](limits.md), exactly as the API does. One request is one call. Batches are refused, because they would slip past the count.
- [Kitchens](kitchens.md), through the same functions the API uses.
- The [rules](rules.md) and the [recipes and foods](catalogue.md) for the four open tools.

**How it fails**
- A tool that can't do what was asked returns a sentence saying why, so the assistant can pass it on or try again.
- An assistant can't tell Rusk what day it is for the cook. The address takes a time zone (`?tz=America/Phoenix`), and without one the day is UTC's.
- Assistants that can only sign in with OAuth can't send an API key, so they get the four open tools.

Rusk doesn't run a model itself. See [No model inside](decisions/no-model-inside.md).
