# Implementation Plan — "Forkcast"

## Phase 0 — Today: interactive prototype
**Goal:** something real to show a recruiter today, proving the UX and the pitch, not the data plumbing.
- [x] Scaffold Vite + React + TypeScript + Tailwind v4
- [x] Mock data layer covering calendar, health, pantry, suggestions, budget
- [x] Tonight screen (calendar pill, health card, main + alternate suggestion cards, reasoning line, accept/skip)
- [x] Pantry screen (quick-add, suggested chips, aging-colored item list)
- [x] Budget screen (weekly bar, grouped checklist)
- [ ] App shell (bottom nav + phone-width container)
- [ ] PWA manifest + iOS home-screen meta tags + icon
- [ ] Deploy to Vercel
- [ ] Verify "Add to Home Screen" on an actual iPhone

## Phase 1 — Core loop, real data
**Goal:** the Tonight loop works with a real calendar and a real (if minimal) pantry, no mocks.
- Stand up Supabase project: auth, `profiles`, `pantry_items` tables
- Google Calendar OAuth2 flow + Edge Function to compute tonight's time-budget tier
- Pantry quick-add UI wired to real `pantry_items` (carry over Phase 0 UI almost unchanged)
- Spoonacular integration: `findByIngredients` + recommendation scorer (pure function, unit tested)
- `suggestion_history` table + dedupe logic so suggestions don't repeat
- Migrate from web to Expo (React Native) for real device distribution beyond a browser tab

## Phase 2 — Personalization
**Goal:** suggestions adapt to dietary needs and (if available) real health signals.
- `dietary_profile` table + onboarding UI for allergies/restrictions/calorie targets
- Filter recommendation engine by dietary profile
- Apply for WHOOP developer API access; integrate once approved (recovery/sleep/strain → scorer input)
- Evaluate Apple HealthKit via a native bridge (e.g. `react-native-health`) — only possible once off pure web, confirms the Expo migration in Phase 1 was the right call

## Phase 3 — Budget-aware shopping
**Goal:** the "grab it on the way home" half, honestly scoped.
- `shopping_list_items` table + budget bar (carry over Phase 0 UI)
- Approximate pricing source (regional average dataset or a pricing API), explicitly not claiming live per-store accuracy
- Spend tracking against `profiles.weekly_budget`

## Sequencing rationale
Calendar-aware scheduling is built first in Phase 1 because it's the one input with no decay problem (the calendar is already accurate) — it's the safest place to prove the recommendation engine works before adding inputs (pantry, health, budget) that are inherently approximate. See PRD "Key risks" for why pantry truth and live store data are sequenced last/never-fully-solved rather than first.
