# App Flow — "Forkcast"

## Navigation structure
Three-tab bottom nav: **Tonight** (home) · **Pantry** · **Budget**. Health signal is not a separate tab — it appears inline on the Tonight screen as a contributing factor, because it's a supporting signal, not a destination a user visits on its own.

## Flow 1 — Tonight (core loop)
1. App opens to Tonight. Greeting + date.
2. Calendar status pill: when the user is free this evening, and what's eating the time before then.
3. Health card: recovery / sleep summary and a one-line note on how it influenced tonight's pick ("recovery is low, kept this low-effort").
4. Main suggestion card: title, time, calories, approximate cost-to-add, and an explicit reasoning line that names all four inputs (calendar + health + pantry + budget) — this line is the product's actual pitch, made visible.
5. User taps **Cook this** → confirmation state, shopping list updates for anything not already on hand. Or taps **Skip** → reveals two alternates.
6. Alternates: same card format, smaller, tappable to accept directly.

## Flow 2 — Pantry (low-friction input)
1. User opens Pantry. Header explicitly states the design philosophy: "a rough sense of what's around, not a full inventory."
2. Quick-add via free-text input (press Enter to add) or one-tap suggested chips (common items not yet logged).
3. Current items list, each tagged with "added today / yesterday / Nd ago." Items older than ~5 days are visually flagged (amber) rather than silently trusted, signaling they may be stale or gone — this is the UI's answer to the decay problem: don't pretend confidence you don't have.
4. Items can be removed with one tap (used it up, or it was wrong).

## Flow 3 — Budget
1. User opens Budget. Header states pricing is approximate, not live per-store.
2. Weekly budget bar: spent vs. budget, with remaining-after-this-list projection.
3. Shopping list grouped by store section (Produce, Dairy, Meat, Pantry), each item tappable to mark as bought, which updates the running total.

## Cross-cutting flow — why the reasoning line matters
Every suggestion shown anywhere in the app (Tonight main card or alternates) is paired with the inputs that drove it. This isn't just UX polish — it's the mechanism that proves the "connects data that already exists" thesis to anyone watching the demo, including a recruiter who has never seen the product before.

## Competitive flow gaps this addresses (from market research)
- Pantry trackers ask for too much upfront logging → Tonight's Pantry flow only ever asks for "a couple of items," never a full inventory.
- Meal planners plan a week ahead and ignore today's actual schedule → Tonight recomputes per evening from the real calendar.
- Retailer AI assumes you'll buy everything from them → Tonight's Budget flow is store-agnostic and approximate by design, not tied to one retailer's checkout.
