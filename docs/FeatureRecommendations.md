# Feature Recommendations — post-Phase-0 expansion

Triggered by request for receipt upload, cuisine browsing, swipe discovery, personalization, "every feature a regular app has," and more integrations. Organized MoSCoW-style (Must / Should / Could / Won't-now) because "every feature" is unbounded — this is a curated cut, not an exhaustive list.

## Must have (core to the pitch, build next)
- **Cuisine-first browse**: pick a cuisine → 3 suggestions from it, filtered by tonight's time/health/budget context same as the main flow.
- **Swipe discovery ("idk, surprise me")**: stack of cards, swipe right to accept/cook, left to pass. This is a UI pattern (Tinder-style), not a new data source — it reuses the same suggestion engine, just changes how options are browsed.
- **Preference learning from swipes/accepts/dismisses**: v1 doesn't need real ML — a scoring heuristic that up-weights cuisines/ingredients/cook-times the user accepts and down-weights what they dismiss is enough to feel "smart" and is honest about its actual sophistication (see Rules.md honesty principle).
- **Receipt upload**: photo of a grocery receipt → parsed line items + prices → auto-updates pantry and budget-remaining. This is the biggest infrastructure jump of the four (see Data section below).
- **Settings screen**: connected integrations (calendar/WHOOP/Apple Health), dietary profile, weekly budget, household size, notification preferences, account/sign-out.
- **Onboarding flow**: the only way users actually get into the settings above is if there's a first-run flow that asks for them.

## Should have (standard app expectations, real but not the differentiator)
- Push notifications: tonight's suggestion ready, budget threshold warnings, "you're free earlier than expected."
- Favorites / "cook this again" history.
- Household sync: shared pantry + shared suggestion for couples/roommates (household_size is already in the schema; this is the natural use for it).
- Dark mode.
- Grocery delivery deep-link: "open in Instacart/Amazon Fresh with this list" — a simple deep link or affiliate widget, not a full inventory/pricing integration. Far more achievable than real retailer data access (see original market research) and genuinely useful.

## Could have (valuable, explicitly later)
- Lightweight read-only "rest of week" outlook — careful here: a full weekly meal-planning view cuts against the deliberate "react to today, don't plan a week ahead" differentiation from the original research. If added, keep it a preview, not a planning commitment.
- Native widget / lock-screen glance at tonight's suggestion (iOS-only, requires the native Expo migration already planned for Phase 1).
- Siri Shortcuts / Apple Watch complication (native-only, later).
- Bank-linked spending (Plaid) as an alternative/supplement to manual receipt upload — bigger lift, more sensitive data, optional once receipt upload proves the value.

## Won't do now
- Full barcode-scanned inventory accuracy — explicitly rejected in the original PRD non-goals; receipt upload is the one new exception because it's user-initiated and bounded (a single photo, not continuous scanning).
- Live per-store pricing — still not accessible to a small team; receipt-derived prices are real but historical, not live.

## Data storage — what each new feature actually requires
None of this works on Phase 0's static mock data. This is the point where real persistence becomes necessary, not optional:

| Feature | Storage need |
|---|---|
| Settings, dietary profile, budget | Postgres row per user (Supabase) — already designed in `schema.md` |
| Swipe/accept/dismiss history | Already designed as `suggestion_history`; swipe adds one more `status` value, not a new table |
| Preference weights (learning) | A derived table or computed view over `suggestion_history` — don't store "the model," store the events and recompute weights |
| Receipt photos | Object storage (Supabase Storage bucket), one file per upload, linked to the user |
| Parsed receipt line items | New table: `receipt_items` (receipt_id, name, price, parsed_at) feeding both `pantry_items` and a spend record |
| OCR/parsing itself | Don't hand-roll this. A dedicated receipt-parsing API (e.g. Veryfi, Taggun) returns structured line items + prices directly; generic OCR (Google Vision/AWS Textract) would require us to also write the line-item/price-extraction logic ourselves on top |

This means: receipt upload and real personalization can't be added to the current static Vercel deploy. They require standing up Supabase now (Auth + Postgres + Storage) — which is exactly Phase 1 from `implementationPlan.md`, just pulled forward sooner than originally sequenced.
