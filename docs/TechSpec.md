# Tech Spec — "Forkcast"

## Two tracks
This project deliberately runs two technical tracks that share a UX but not a codebase yet:

- **Phase 0 (today): static-data web prototype.** No backend, no auth, no real APIs. Exists purely to validate UX/pitch quickly and safely (a live OAuth failure mid-demo is worse than an honest mock).
- **Phase 1–3 (real build): native mobile app with real integrations.** Described below for planning purposes; not implemented yet.

## Phase 0 architecture (current)
```
React + TypeScript (Vite) ── Tailwind CSS v4 (via @tailwindcss/vite) ── lucide-react icons
        │
        ▼
  Static mock data module (src/data/mock.ts)
        │
        ▼
   Deployed to Vercel (static site) ── installed on phone via "Add to Home Screen" (PWA manifest)
```
No backend, no database, no network calls beyond loading the page once. All "connections" (calendar, WHOOP, Apple Health) are presented as already-connected UI state backed by hardcoded data.

## Phase 1–3 architecture (planned)
```
React Native (Expo, TypeScript)
        │
        ├── Supabase Auth ── Supabase Postgres ── Supabase Edge Functions
        │         (profiles, pantry_items, calendar_connections,
        │          evening_windows, suggestion_history, budget data)
        │
        ├── Google Calendar API (OAuth2, read-only) ──> Edge Function computes
        │                                               tonight's time-budget tier
        │
        ├── Spoonacular API (findByIngredients + nutrition) ──> recommendation engine
        │
        ├── WHOOP API (OAuth2, recovery/sleep/strain) ── once developer access approved
        │
        └── Apple HealthKit ── requires native bridge (e.g. react-native-health);
                                not reachable from a web app/PWA at all
```

### Why this stack
- **Expo over bare React Native:** faster iteration, no native build tooling required for most of the work, easy device testing via Expo Go.
- **Supabase over a custom backend:** Postgres + Auth + Edge Functions out of the box means engineering time goes into the recommendation logic, not backend plumbing — important for a project built incrementally by one person.
- **Spoonacular over building a recipe database:** `findByIngredients` is purpose-built for "what can I make with what I have," and it carries nutrition data needed for Phase 2.

### Core recommendation engine (pure function, testable in isolation)
```
score(pantryItems, timeTier, healthSignal, recentHistory, budgetRemaining) -> RankedSuggestion[]
```
Inputs are all simple, serializable values — this function has no I/O, which is what makes it unit-testable without mocking network calls (see Rules.md).

### Error handling (Phase 1+)
- Calendar token expired/revoked → fall back to a manual "how much time tonight?" picker. Never blocks the core flow.
- Spoonacular outage/rate-limit → fall back to a small seeded set of generic pantry-friendly recipes shipped with the app.
- Pantry list too sparse to suggest anything → explicit empty state asking for a couple of items, never a fabricated suggestion.
- WHOOP/HealthKit unavailable or not connected → health signal is optional input to the scorer, not a hard dependency; suggestions still work without it.

### Testing strategy (Phase 1+)
- Unit tests on the recommendation scorer (pure function — the highest-value thing to test).
- Fixture-based tests on calendar-response → time-tier bucketing.
- One end-to-end pass per release on a real device through: connect calendar → add pantry items → see suggestion → accept.

### Data/privacy notes
- OAuth tokens (Calendar, WHOOP) are stored server-side (Supabase, encrypted at rest), never shipped to the client.
- Health data (WHOOP/HealthKit) is treated as sensitive: stored only as much as needed to drive same-day suggestions, not retained indefinitely without a stated reason.
