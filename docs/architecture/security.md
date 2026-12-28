# Security

What Rusk trusts, what it doesn't, and why a visitor can't spend the owner's money.

## Who is trusted with what

| From | Trusted for | Not trusted for |
| --- | --- | --- |
| Anyone | Reading recipes, asking for suggestions | Who they say they are. Their address comes from Cloudflare, not from them |
| A phone with a session cookie | Its own kitchen | Changes sent from another site's page |
| An API key | Its own kitchen | Deleting the kitchen or making more keys |
| A calendar link | Reading dinners and use-by days | Anything else |
| Another website | Text to show in a form | Being a safe address, a sensible size or an honest type |

[Keys](keys.md) has the detail. Only hashes are stored, so a copy of the database opens no kitchen.

## Why nobody can run up a bill

- Rusk calls no paid service. There is no model, no paid API and no key for one ([No model inside](decisions/no-model-inside.md)).
- The two outside services are free and need no key: Open Food Facts, and the page in a recipe link.
- It runs on free plans that stop when they run out and don't charge. A flood can take the site down for the rest of the day. It can't cost anything.
- [Limits](limits.md) make that hard to do from one address, and the daily totals cap what everyone can do together.

This holds as long as nobody upgrades either account to a paid plan.

## Links a stranger chose

[Reading a recipe link](recipe-links.md) makes the server fetch an address somebody typed.

- Only `https` on its normal port, with no name or password in the address.
- Every redirect is checked again, and it follows three at most.
- On Cloudflare there is no private network behind the server, and `global_fetch_strictly_public` in `wrangler.jsonc` keeps it that way.
- On any other host, the address is checked as the connection opens. A name that changes its answer between a check and the request can't lead inside.
- The page is read as text up to 3 MB. None of its scripts run.

## What could still go wrong

- Someone with an unlocked phone has that kitchen.
- A flood from many addresses can use up a free day.
- Allergens are read from ingredient lists and can be incomplete. The app says so where it matters.
- The database's own backups and access are the host's job, not Rusk's.
