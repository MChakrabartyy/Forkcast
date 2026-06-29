# Design — "Forkcast"

## Why the first version got redesigned
The Phase 0 v1 build (teal gradients, emoji-as-artwork, default Tailwind spacing) read as generic AI-generated UI — recognizable because thousands of AI-built apps default to the same patterns. This version replaces it with a system tied to the actual brand name and pun ("Forkcast" = fork + forecast), built on real component primitives instead of hand-rolled defaults.

## Foundation: shadcn/ui + 21st.dev, not hand-rolled
The app now runs on shadcn/ui (Nova preset: Lucide icons, Geist Variable font) as its component foundation, installed via the standard `npx shadcn add` flow — the same registry convention 21st.dev components use, so additional polished components (swipe decks, sheets, settings patterns) can be pulled in the same way for later phases. Path aliases (`@/*`) and `components.json` are configured for this. Custom components (`TonightScreen`, `PantryScreen`, `BudgetScreen`, `BottomNav`) compose shadcn primitives (`Card`, `Badge`, `Button`, `Input`, `Progress`) rather than reimplementing them.

## Visual identity
- **Primary brand color**: warm burnt-orange (`oklch(0.6 0.19 41)`, roughly `#ea580c`) — appetite-evoking, distinct from the teal/purple default that most AI-built SaaS/recipe apps converge on.
- **Background**: warm-tinted off-white (`oklch(0.98 0.008 75)`), not pure white/gray — avoids the sterile default-Tailwind feel.
- **Typography**: Geist Variable throughout (via `@fontsource-variable/geist`), tight tracking on headlines (`tracking-tight`), bold weight at large sizes for the screen titles ("Tonight's forecast," "What's around," "This week") instead of system-ui defaults.
- **The forecast motif (the actual brand mechanism, not decoration)**: every suggestion is tagged with an effort tier — quick / moderate / relaxed — derived from cook time, each rendered as a distinct gradient (sunrise orange → dusk magenta → night indigo) with a matching Sun/Sunset/Moon icon badge. This literalizes "Forkcast" as a forecast for your evening, and gives the suggestion cards a reason to have different colors instead of an arbitrary palette.
- **Dish icons replace emoji**: each suggestion gets a Lucide line icon (`Soup`, `Citrus`, `Egg` for now) instead of an emoji glyph. Same reliability rationale as before (zero network risk, renders everywhere) but reads as an intentional icon system rather than placeholder art, and stays consistent with the rest of the app's icon language.
- **Radius**: tightened from the shadcn default (`0.625rem` → `0.55rem`) for a slightly less "bubbly" feel.

## Layout decisions
- The Tonight screen's alternate suggestions moved from stacked full-width cards to a horizontal snap-scroll row — breaks the "everything is an equal-width stacked card" monotony that reads as templated.
- Pantry's aging color-coding now uses the brand accent (warm peach) for fresh items and amber for stale ones, replacing the arbitrary teal/gray/amber set from v1.
- Bottom nav's active state is a filled pill (accent background + primary-colored icon/label) rather than a plain color change — small detail, but it's the kind of intentional micro-interaction that default Tailwind layouts skip.

## What's intentionally unchanged
The information architecture, screen flows, and underlying philosophy (honest about approximation, low-friction pantry input, reasoning made visible) are exactly as specified in `appFlow.md` and `Rules.md`. This was a visual system replacement, not a UX rework — confirm the new look before any further structural changes.

## Accessibility notes (carried over, still applies)
- Color is never the only signal — pantry aging and budget status also use text labels, not just color, for colorblind users.
- Tap targets sized for one-handed phone use (full-width rows, ≥44px tall — note: a few shadcn defaults like `Badge` and `Input` ship smaller than this and were explicitly resized, e.g. `h-11` inputs, `h-auto` chips).
- Designed mobile-first; the phone-width container (`max-w-md`) keeps this true on desktop preview too.
