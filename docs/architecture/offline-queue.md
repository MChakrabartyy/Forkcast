# Offline queue

Makes a change show at once and reach the server when it can.

**Where:** `src/client/store.ts` holds the state and the queue. `src/client/actions.ts` lists every kind of change, with its request and its local effect side by side. `public/sw.js` keeps the app's own files.

**How it works**
1. The phone keeps the last answer from the server (the base) and a list of changes the server hasn't taken yet.
2. The screen shows the base with those changes applied on top.
3. Changes are sent one at a time, in order. Each answer is the whole kitchen, and it becomes the new base.

**Talks to**
- The [API](api.md), one request for each change.
- The [rules](rules.md), to guess a use-by day before the server answers.

**How it fails**
- No signal, a server fault or a rate limit: the change stays in the queue and is tried again.
- A change the server refuses is dropped, and the cook is told why. The screen goes back to the truth. A refused recipe is the exception: its text stays on the phone, and the Recipes screen offers it again.
- A request can arrive twice when an answer is lost. New rows carry an id chosen by the phone, so the second copy does nothing.
- If the phone's storage is full or blocked, the app still works but forgets its offline copy when it closes.

See [Answer with the whole kitchen](decisions/whole-kitchen.md) for why it works this way.
