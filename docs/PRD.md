# Product Requirements Document — "Forkcast"

## One-line pitch
Forkcast knows what's roughly in your fridge, how much time you actually have this evening, how your body's doing, and what you've already spent this week — and just tells you what to make and what to grab on the way home. Not a recipe app, not a meal kit: an orchestration layer over data that already exists.

## Problem
Deciding what to cook is a small, daily decision that quietly costs a lot of mental energy, and the existing app category hasn't solved it:

- Pantry-tracking apps (Recipy, SuperCook, KitchenPal, Cooklist) decay — users log diligently for 1–2 weeks, then abandon, because manual entry doesn't survive contact with a real kitchen (half-used onions, snack raids, items bought without a receipt).
- Meal-planning apps (Ollie, AnyList, Plan to Eat, the now-defunct PlateJoy) plan a week in advance but don't react to today's actual schedule or energy level.
- Smart-fridge hardware (Samsung Family Hub, LG ThinQ) still misidentifies contents and isolates the data to its own ecosystem.
- Retailer AI (Instacart's Cart Assistant) has the best data (real inventory, real pricing) but is built to route you to checkout on their platform, not to optimize across stores or your existing pantry.
- **Crumb** (live on iOS/Android, Product Hunt-launched) already does voice-based pantry entry, receipt/photo scanning, AI expiry tracking, and ingredient-based recipe suggestions — i.e. much of the pantry/receipt half of this product already exists and is shipped. It has no calendar awareness, no health integration, and no budget tracking.

No competitor connects calendar, pantry, health, and budget into a single decision — that combination, not the pantry/receipt mechanics alone, is the actual differentiator. See market research summary in conversation history / `appFlow.md` competitive notes.

## Target user
Initially: the builder (single user, portfolio/demo context). Designed to generalize to busy individuals/couples who cook most weeknights and feel decision fatigue around dinner, not people optimizing for elaborate home cooking.

## Core value proposition
One screen, every evening: "Here's what to make tonight, here's why, and here's what to grab." The "why" (reasoning trace across calendar + health + pantry + budget) is the product's actual differentiator — competitors solve one input, this orchestrates four.

## Goals
1. Prove the cross-domain orchestration thesis convincingly, even before every data source is real.
2. Avoid the two failure modes that kill this category: manual-pantry-entry decay, and dependence on retailer data access nobody can get as a small team.
3. Ship something demoable fast (same-day prototype), then build the real version incrementally without redoing the UX.

## Scope by phase
- **Phase 0 (today): Interactive prototype.** Web app, all four data sources mocked but visually real, deployed and installable on a phone via Add to Home Screen. Purpose: validate the UX and pitch, not the data plumbing.
- **Phase 1: Core loop, real data.** Real Google Calendar read (time-budget tiering) + low-friction pantry quick-add + a real recipe API (Spoonacular) recommendation engine.
- **Phase 2: Personalization.** Real dietary needs/nutrition goals as user-profile data; WHOOP API (recovery/sleep/strain) once developer access is approved; Apple HealthKit via a native bridge if we move off pure web.
- **Phase 3: Budget-aware shopping.** Approximate/regional grocery pricing (no live per-store data — that requires retailer partnerships we don't have); spend tracking against a weekly budget.

## Explicit non-goals
- Full barcode/receipt-scanned inventory accuracy. The product accepts "good enough" pantry state by design — this is a deliberate differentiator, not a missing feature.
- Live per-store pricing/inventory. No small team gets real-time Walmart/Kroger data; the budget feature is honest about being approximate.
- Recipe content/meal-kit delivery. This is a decision layer, not a content or fulfillment business.

## Success criteria
- Phase 0: a recruiter or outside viewer understands the product's differentiation within 30 seconds of seeing the Tonight screen.
- Phase 1+: a real user's pantry list and calendar produce a suggestion they'd actually cook, most days, without needing to re-log pantry state daily.

## Key risks (carried over from market research)
- Pantry truth decay — mitigated by treating pantry input as a low-friction, decaying signal rather than a maintained inventory.
- No retailer data access — mitigated by treating store pricing as approximate, never claiming live accuracy.
- Scope creep across four integrations — mitigated by explicit phasing; Phase 0 proves the concept before any of the hard integrations are built.
