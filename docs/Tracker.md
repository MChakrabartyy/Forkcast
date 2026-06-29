# Tracker — "Forkcast"

| Item | Phase | Status | Notes |
|---|---|---|---|
| Market research (competitors, dealbreakers) | — | Done | See conversation history; informed PRD non-goals |
| Tech stack decision (Expo + Supabase) | — | Done | Chosen for Phase 1+; Phase 0 uses Vite instead, deliberately lighter |
| PRD / TechSpec / appFlow / design / schema / implementationPlan docs | — | Done | This pass |
| Vite + Tailwind scaffold | 0 | Done | `fridge-app/` |
| Mock data layer | 0 | Done | `fridge-app/src/data/mock.ts` |
| Tonight screen | 0 | Done | `fridge-app/src/components/TonightScreen.tsx` |
| Pantry screen | 0 | Done | `fridge-app/src/components/PantryScreen.tsx` |
| Budget screen | 0 | Done | `fridge-app/src/components/BudgetScreen.tsx` |
| Bottom nav | 0 | Done | `fridge-app/src/components/BottomNav.tsx` |
| App shell (phone container + tab state) | 0 | Done | `fridge-app/src/App.tsx` |
| PWA manifest + iOS meta tags + icon | 0 | Done | `fridge-app/public/manifest.webmanifest`, `icon.svg`, `index.html` |
| Vercel deploy | 0 | Done | https://fridge-app-gamma-gilt.vercel.app |
| Phone verification (Add to Home Screen) | 0 | Done | Verified working, no console errors |
| Rebrand "Tonight" → "Forkcast" | 0 | Done | Name research + redesign pass; domain/trademark check still manual/pending |
| Visual redesign (shadcn/ui + Geist + forecast motif) | 0 | Done | Replaced generic teal-gradient v1 look; see `design.md` |
| Cuisine-first browse flow | 0 | Done | `DiscoverScreen.tsx` |
| Swipe discovery ("idk, surprise me") | 0 | Done | `SwipeDeck.tsx`, framer-motion |
| Preference learning (cuisine scoring) | 0 | Done | `lib/preferences.ts`, localStorage |
| Settings sheet + onboarding flow | 0 | Done | `SettingsSheet.tsx`, `Onboarding.tsx` |
| Real food photography on suggestion cards | 0 | Done | 10 verified Unsplash photos, one per dish category, with gradient+icon fallback on load failure |
| Full ingredient lists per recipe | 0 | Done | `mock.ts` |
| Rename to Forkcast (Vercel project + URL) | 0 | Done | https://forkcast-manishas-projects-80cd5577.vercel.app (SSO protection disabled for public demo access) |
| Butter-yellow primary palette (replacing orange) | 0 | Done | `index.css`, both light/dark |
| Goals + diet onboarding/Settings, diet-aware filtering | 0 | Done | `lib/goals.ts`, wired into Tonight/Discover via `pickTonightSuggestions`/`compatibleWithDiet` |
| Recipe detail sheet (full steps + goal-aware calorie note) | 0 | Done | `RecipeDetailSheet.tsx` |
| Mock receipt scan flow | 0 | Done | `ReceiptScanSheet.tsx`, Pantry screen |
| Git repo + push | 0 | Done | https://github.com/MChakrabartyy/Forkcast |
| Supabase project + profiles/pantry_items tables | 1 | Not started | Needed sooner than originally planned — receipt upload and real personalization depend on it |
| Google Calendar OAuth + time-tier Edge Function | 1 | Not started | |
| Spoonacular integration + recommendation scorer | 1 | Not started | |
| Migrate to Expo (React Native) | 1 | Not started | Required before HealthKit is possible |
| Receipt upload + parsing (Veryfi/Taggun) | 1 | Not started | See `FeatureRecommendations.md` |
| Preference learning from swipe/accept/dismiss | 1 | Not started | Heuristic scoring, not ML, for v1 |
| Dietary profile + filtering | 2 | Not started | |
| WHOOP API integration | 2 | Not started | Blocked on WHOOP developer approval |
| Apple HealthKit integration | 2 | Not started | Blocked on Expo migration |
| Shopping list + budget tracking (real) | 3 | Not started | |
| Approximate pricing data source | 3 | Not started | |
| Grocery delivery deep-link (Instacart/Amazon Fresh) | 3 | Not started | See `FeatureRecommendations.md` |

## How to use this file
Update status inline as work happens; this is the single source of truth for "what's actually done" versus the aspirational PRD/plan. Keep notes terse — link to the relevant file or doc instead of re-explaining.
