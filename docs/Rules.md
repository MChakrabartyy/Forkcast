# Rules — "Forkcast"

Engineering and product guardrails for this project. Read before adding anything new.

## Honesty about data
- Never let the UI claim more precision or freshness than the underlying data actually has. Pantry state is approximate by design — don't add copy or features that imply a maintained, accurate inventory.
- Budget/pricing is approximate, not live per-store. Don't wire in a "real-time price" claim unless we actually have a live per-store feed (we don't, and likely won't as a small team — see PRD).
- Mocked data (Phase 0) and real data (Phase 1+) must never look identical in the codebase without a clear marker — keep mock data isolated in `src/data/mock.ts`-style modules, not inlined into components, so it's obvious what's fake when the real integration goes in.

## Scope discipline
- Don't build Phase 2/3 features while Phase 0/1 is incomplete. The phasing in `implementationPlan.md` exists specifically to stop scope creep across four independent integrations (calendar, pantry, health, budget) — pick one at a time.
- Don't add a feature "while we're at it." If it's not in the current phase's task list, it goes into `implementationPlan.md` for a later phase instead of into the code.

## Code conventions (Phase 0, web prototype)
- Functional React components, TypeScript, no class components.
- Keep mock data and presentation separate: components import from `src/data/mock.ts`, never hardcode sample content inline.
- One component per file, named for what it shows (`TonightScreen`, `PantryScreen`, `BudgetScreen`, `BottomNav`).
- Tailwind utility classes for styling; no separate CSS files per component.
- No state management library for Phase 0 — `useState` is sufficient at this scale; don't add Redux/Zustand/etc. until there's an actual cross-screen state problem they solve.

## Code conventions (Phase 1+, real build)
- The recommendation engine must be a pure function (inputs in, ranked suggestions out, no I/O) so it can be unit tested without mocking network calls.
- OAuth tokens are never sent to or stored on the client — server-side (Supabase Edge Functions/Vault) only.
- Every external integration (Calendar, Spoonacular, WHOOP, HealthKit) needs an explicit fallback path before it ships — see "Error handling" in `TechSpec.md`. No integration is allowed to be a hard dependency that blocks the core Tonight flow.

## Demo conduct
- Never present mocked data as live in front of an audience without saying so if directly asked. It's fine to demo a prototype as a prototype; it's not fine to claim a live Apple Health/WHOOP pull that isn't happening.
- Apple HealthKit cannot be accessed from a web app under any circumstance — don't let demo framing imply otherwise.

## Documentation hygiene
- `Tracker.md` reflects actual status, not aspiration — update it the same session work happens, not retroactively.
- If a decision in `PRD.md`/`TechSpec.md` changes, update the doc in the same change; don't let docs and code drift.
