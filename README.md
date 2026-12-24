# Forkcast

## Rusk

Rusk is the current installable app. It reads product barcodes, saves ingredients to a pantry, and turns three dinners into one grocery list.

[Open Rusk](https://rusk-kitchen.vercel.app/) · [Source and setup](rusk/README.md) · [Try a live barcode lookup](https://rusk-kitchen.vercel.app/api/product?code=0076808280081)

## Original Forkcast prototype

**Dinner, decided.** Forkcast looks at your calendar, what's actually in your fridge, your health data, and your budget — and tells you what to make tonight, and why, instead of you bouncing between five apps that don't talk to each other.

**Live:** https://forkcast-manishas-projects-80cd5577.vercel.app — open in Safari on iPhone → Share → Add to Home Screen, it installs like a real app, no App Store needed.

<img src="docs/screenshots/tonight-light.png" width="280" alt="Tonight screen, light mode"> <img src="docs/screenshots/tonight-dark.png" width="280" alt="Tonight screen, dark mode"> <img src="docs/screenshots/recipe-detail.png" width="280" alt="Recipe detail with goal-aware nutrition note">

## The problem

Every app in this space solves one slice of "what's for dinner": pantry trackers (Crumb, Cooklist) know what you have but nothing about your evening; meal planners (AnyList, Plan to Eat) know your calendar but nothing about your pantry; calorie trackers know your goals but nothing about either. None of them combine calendar + pantry + health + budget into one decision — so you're still doing the math yourself at 6pm, exhausted. See [`docs/PRD.md`](docs/PRD.md) for the full competitive breakdown.

## What it does

| | |
|---|---|
| **Tonight** — one suggestion, with the reasoning shown ("free after 6:30 · recovery is low so this stays quick · uses what you already have"), not just a recipe card | <img src="docs/screenshots/tonight-light.png" width="200"> |
| **Discover** — browse by cuisine, or swipe through options Tinder-style; the app remembers what you like and reorders cuisines accordingly | <img src="docs/screenshots/discover-cuisines.png" width="200"> |
| **Recipe detail** — full ingredients and steps, plus a calorie note adjusted to your stated goal (cutting, bulking, maintaining) | <img src="docs/screenshots/recipe-detail.png" width="200"> |
| **Pantry + receipt scan** — low-friction quick-add, aging-colored by freshness, with a mock "scan a receipt" flow that populates it for you | <img src="docs/screenshots/receipt-scan.png" width="200"> |
| **Settings** — goals, diet, connected integrations, budget, notifications, all in one place | <img src="docs/screenshots/settings.png" width="200"> |

Onboarding asks your goal and diet up front; recipes that don't fit get filtered out everywhere in the app, not just on one screen.

## What's real vs. mocked (read this before assuming anything)

This is a **Phase 0 prototype** — the UX and product thesis are real and fully interactive; the data sources behind them are not live yet, by design (see [`docs/Rules.md`](docs/Rules.md)):

- **Calendar, WHOOP, Apple Health** — shown as connected with realistic sample data. No OAuth flow exists yet.
- **Receipt scanning** — the upload flow is real, the OCR is a 1.4s timer that returns a fixed item list. Real parsing needs a backend and a service like Veryfi or Taggun (see [`docs/FeatureRecommendations.md`](docs/FeatureRecommendations.md)).
- **Pantry "freshness" and recipe photos** — deliberately approximate. Pantry items decay by a simple day-count heuristic rather than claiming real shelf-life accuracy; dish photos are sourced per category, not photographed per dish, with a verified fallback if an image fails to load.
- **Grocery pricing** — directionally useful, not live per-store. No small team gets real-time retailer pricing access; the app is honest about that instead of faking it.

Everything else — the recommendation logic, diet filtering, preference learning from swipes, the onboarding flow, dark mode — runs on real client-side logic against the mock data, not canned screens.

## Architecture

```
React 19 + TypeScript + Vite 6
Tailwind CSS v4 + shadcn/ui (Nova preset: Geist font, Lucide icons)
framer-motion (swipe gestures)
localStorage for preferences/goals/theme (no backend yet — see roadmap)
Deployed: Vercel · Source control: this repo
```

Why this stack: a static prototype doesn't need Next.js's SSR/API routes, so Vite kept the build fast and the dependency surface small. shadcn/ui over hand-rolled components so the design system is extendable (swap in 21st.dev components later) instead of fighting bespoke CSS. Full rationale in [`docs/TechSpec.md`](docs/TechSpec.md) and [`docs/design.md`](docs/design.md).

```
fridge-app/src/
├── components/        screens (TonightScreen, DiscoverScreen, PantryScreen, BudgetScreen)
│   ├── ui/             shadcn primitives — edit in place when a primitive needs a new variant
│   └── *Sheet.tsx       Settings, RecipeDetail, ReceiptScan — all slide-over sheets
├── data/mock.ts        the entire fake dataset — this is what gets replaced by real APIs in Phase 1
├── lib/
│   ├── theme.ts         effort-tier → gradient/icon mapping, the actual "forecast" brand mechanism
│   ├── goals.ts         goal/diet state + the calorie-note heuristic
│   └── preferences.ts   cuisine-preference learning (localStorage-backed)
└── hooks/useTheme.ts    dark mode toggle
```

## Running it locally

```bash
cd fridge-app
npm install
npm run dev       # http://localhost:5173
npm run build     # type-checks via tsc -b, then builds
```

No environment variables needed — there's no backend yet.

## Decisions and tradeoffs (the actual engineering judgment calls)

A few things that happened during the build that are more interesting than "it works":

- **Vite 8 needed Node 20.19+; this machine has 20.17.** Rather than touch the global Node install mid-build, pinned `vite@^6` and `@vitejs/plugin-react@^4` — a dependency downgrade is reversible in seconds, a Node upgrade is not something to do under time pressure.
- **The shadcn CLI silently wrote new components to a stray `@/` directory at the repo root** instead of resolving the `@/components/ui` alias correctly. Caught it by noticing the install paths the CLI printed looked wrong, diffed the duplicate `button.tsx` against the real one (identical, safe to discard), moved the genuinely new files into place, and deleted the stray directory.
- **`loading="lazy"` on dish photos caused them to silently not paint** in automated screenshots, even though the network request succeeded — removed it, since these are above-the-fold images with no real lazy-load benefit anyway. Don't assume a passing network request means a passing visual check.
- **Vercel's default SSO deployment protection put the project's own clean URL behind a login wall** after a rename. Diagnosed with `vercel project protection`, disabled it deliberately for public demo access rather than working around it with an uglier URL.
- **Diet filtering had to be real, not cosmetic** — toggling keto in Settings actually changes which recipe `pickTonightSuggestions()` returns, with the displayed reasoning text regenerated to match, because a personalization feature that doesn't change behavior isn't a feature.

## Roadmap

Phase 0 (this repo, done) proves the UX. Phase 1+ is the real build: Supabase (auth/Postgres/storage), Google Calendar OAuth, Spoonacular for recipes, WHOOP API, Apple HealthKit via a native bridge, real receipt OCR. Full phased plan in [`docs/implementationPlan.md`](docs/implementationPlan.md); current status in [`docs/Tracker.md`](docs/Tracker.md).

## Docs

| File | What's in it |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Problem, competitive landscape, non-goals |
| [`docs/TechSpec.md`](docs/TechSpec.md) | Architecture for both Phase 0 and the planned real build |
| [`docs/design.md`](docs/design.md) | Visual system and why it looks the way it does |
| [`docs/schema.md`](docs/schema.md) | Planned Postgres schema for Phase 1 |
| [`docs/Rules.md`](docs/Rules.md) | Engineering guardrails — what this project will and won't pretend to be |
| [`docs/Tracker.md`](docs/Tracker.md) | Live status of every feature, mock vs. real |

## Built with

Designed and directed end-to-end by me — product decisions, architecture, design system, debugging — built by pairing with Claude Code rather than hand-typing every line. The decisions above are mine; the typing speed isn't.

## License

MIT
