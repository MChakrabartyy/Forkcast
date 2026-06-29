Design system for "Forkcast" — a mobile app (390px-wide phone viewport) that turns calendar availability, pantry contents, health data, and budget into one nightly dinner suggestion.

BRAND: name is a fork+forecast pun — every recommendation carries a "forecast" badge (Sun/Sunset/Moon icon) for effort tier (quick/moderate/relaxed). Tone: warm, honest about uncertainty, never over-claims precision (e.g. "approximate pricing," "a rough sense of what's around" — not "accurate inventory").

PALETTE (restrained, 4 hues, each one clear job — do not add more):
- Base/background: butter yellow, light, low-chroma (oklch ~0.96 0.045 95)
- Primary/brand/CTA: burnt orange (oklch ~0.6 0.19 41)
- Fresh/positive signal: green (pantry-fresh tags, "relaxed" effort tier)
- Health/body signal: pink/rose (recovery stats, "moderate" effort tier)
- Dark mode: warm charcoal background (oklch ~0.17 0.018 65), same 4 hues at adjusted lightness, never pure black/white

TYPOGRAPHY: Geist Variable, tight tracking on headlines, bold large titles (28px screen titles), no secondary font.

COMPONENTS NEEDED: hero suggestion card (gradient bg by effort tier, dish line-icon not photo/emoji, title, time/cal/cost row, reasoning line, accept/skip actions); compact horizontal-scroll variant of same card; status pill (icon + 2-line text); stat card (ring/badge + supporting line); quick-add chip row; aging-tinted list row (color = recency, label = relative time, not timestamp); grouped checklist row with running total; bottom tab bar with filled-pill active state; floating circular icon-button (theme toggle).

CONSTRAINTS: mobile-first, phone-width container, large tap targets (≥44px), color is never the only signal (pair with text/icons), built on shadcn/ui primitives (Card/Badge/Button/Input/Progress) — extend, don't replace. Reference implementation: `fridge-app/src/components/`, tokens in `fridge-app/src/index.css`, effort/gradient logic in `fridge-app/src/lib/theme.ts`.

Generate/refine one component at a time against this spec, not a full repaint.
