# Forkcast

A mobile app that knows what's roughly in your fridge, how much time you have tonight, how your body's doing, and what you've spent this week — and just tells you what to make and what to grab. Full product context lives in `docs/` (read `docs/PRD.md` first); this file is the fast-orientation summary.

## Current state
Phase 0: a static-data web prototype proving the UX, not the backend. Code lives in `fridge-app/`. Live at https://fridge-app-gamma-gilt.vercel.app. No git repo yet, no backend, no auth — everything in `fridge-app/src/data/mock.ts` is fake by design (see `docs/Rules.md`).

## Stack (Phase 0, current)
React + TypeScript + Vite, Tailwind CSS v4, shadcn/ui (Nova preset: Lucide icons + Geist Variable font) as the component foundation — pull additional components via `npx shadcn add <url>`, including from 21st.dev, rather than hand-rolling. Deployed to Vercel via `vercel --prod` (device-flow OAuth login if the CLI session expires).

## Stack (Phase 1+, planned, not built)
React Native (Expo) + Supabase (Auth/Postgres/Storage/Edge Functions) + Google Calendar API + Spoonacular + WHOOP API + Apple HealthKit (native bridge only — not reachable from web). Full schema in `docs/schema.md`.

## Non-negotiable design principles (see docs/Rules.md for full list)
- Never claim more precision than the data has — pantry state is an approximate, decaying signal, not a maintained inventory; budget pricing is approximate, not live per-store.
- Don't build features from a later phase while the current phase is incomplete — check `docs/implementationPlan.md` and `docs/Tracker.md` before adding scope.
- Every external integration needs a fallback path that never blocks the core "what do I make tonight" flow.
- Mock data and real data must never look identical in code — mock data stays isolated in `data/mock.ts`-style modules.

## Visual identity
Brand name: **Forkcast** (fork + forecast). Palette: butter-yellow background, burnt-orange primary/brand, green for "fresh" pantry signals, pink/rose for health signals — four hues, each with one clear job, deliberately restrained. Suggestion cards carry a quick/moderate/relaxed "forecast" badge (Sun/Sunset/Moon) tied to cook time, each with its own gradient (orange/pink/green respectively). Dark mode is implemented (`fridge-app/src/hooks/useTheme.ts`, toggle button in `App.tsx`) via Tailwind's `dark:` variant and shadcn's `.dark` CSS-variable block in `index.css` — extend both the light and dark token blocks together, never just one. Full rationale in `docs/design.md`.

## Where things are
- `docs/` — PRD, TechSpec, appFlow, design, schema, implementationPlan, Tracker, Rules, SkillsAndMCPs, FeatureRecommendations. Tracker.md is the source of truth for what's actually done vs. aspirational.
- `fridge-app/src/components/` — `TonightScreen`, `PantryScreen`, `BudgetScreen`, `BottomNav`, plus `ui/` (shadcn primitives — edit in place when a primitive needs a new variant, e.g. `Progress`'s `indicatorClassName`).
- `fridge-app/src/lib/theme.ts` — effort-tier → gradient/icon mapping, the actual mechanism behind the "Forkcast" brand pun.
- `fridge-app/src/data/mock.ts` — all fake data for Phase 0. This is what gets replaced by real Supabase/API calls in Phase 1, with the same shape.

## Verifying changes
Run `npx tsc --noEmit` and `npm run build` from `fridge-app/` before considering a UI change done. For visual changes, use Playwright (installed ad hoc, not a project dependency) to screenshot at a 390×844 mobile viewport and check for console errors — don't just trust that the build succeeded.

## Known gaps
No git repo — nothing here is version-controlled yet. `find-skills` and `ui-ux-pro-max` plugins are installed but need a Claude Code restart to register. `ui-ux-pro-max` is from an unverified publisher.
