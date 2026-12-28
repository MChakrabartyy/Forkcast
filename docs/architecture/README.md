# Architecture

How Rusk is put together, as notes that link to each other. Open this folder as a vault in Obsidian to walk through them, or start here on GitHub.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="map-dark.svg">
  <img src="map-light.svg" alt="A graph of the notes in this folder and the links between them. The API and the rules have the most.">
</picture>

A line means that one note links to the other, because one part uses the other or a decision shaped it. `npm run map` draws the picture from those links, and a test fails when it is out of date.

**Start with** the [flows](flows.md), which follow three requests from the phone to the database and back.

**What people use**
- [Phone app](phone-app.md)
- [Offline queue](offline-queue.md)
- [Website](website.md)

**The server**
- [Front door](front-door.md)
- [API](api.md)
- [MCP server](mcp-server.md)
- [Keys](keys.md)
- [Limits](limits.md)
- [Kitchens](kitchens.md)
- [Recipe links](recipe-links.md)
- [Barcodes](barcodes.md)
- [Security](security.md)

**The rules and the data**
- [Rules](rules.md)
- [Recipes and foods](catalogue.md)
- [Database](database.md)

**Decisions**
- [One Durable Object](decisions/one-durable-object.md)
- [Count twice](decisions/count-twice.md)
- [Answer with the whole kitchen](decisions/whole-kitchen.md)
- [One set of rules](decisions/one-set-of-rules.md)
- [Unread means no](decisions/unread-means-no.md)
- [No accounts](decisions/no-accounts.md)
- [No model inside](decisions/no-model-inside.md)
