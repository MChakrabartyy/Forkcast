# Recipe links

Reads a recipe from someone else's page, so the cook doesn't have to type it.

**Where:** `src/server/import.ts`, called by `src/app/api/v1/kitchen/recipes/read/route.ts`.

**How it works:** it fetches the page, finds the recipe data that sites publish for search engines, and fills in the form. Nothing is stored until the cook has checked it and saved. The recipe stays in that kitchen, with a link back to where it came from.

**Talks to**
- The website in the link, and nothing else.
- The [rules](rules.md), to put the steps and ingredient lines in the shape the form expects.

**How it fails**
- A page with no recipe data, or a site that refuses, gives a message that says to copy the text in instead.
- A page over 3 MB, slower than 9 seconds or behind more than three redirects is given up on.
- A recipe too long for Rusk is shown whole, and the form says what to shorten. It is never cut without saying so.
- A link is the one place where a stranger chooses what the server connects to. [Security](security.md#links-a-stranger-chose) covers that.
