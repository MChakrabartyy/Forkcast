# Skills, Tools, Connectors & APIs — "Forkcast"

## Used today (Phase 0 build)
| Tool | Purpose |
|---|---|
| Vite + React + TypeScript | App scaffold and dev server |
| Tailwind CSS v4 (`@tailwindcss/vite`) | Styling, zero separate config file needed |
| shadcn/ui CLI (`npx shadcn add`) | Component foundation (Nova preset: Lucide + Geist) — same registry convention 21st.dev components use, so 21st.dev pieces can be pulled in later the same way |
| Geist Variable font (`@fontsource-variable/geist`) | Real typography instead of system-ui defaults — part of fixing the "looks very AI" critique |
| lucide-react | Icon set — also used for dish icons, replacing emoji-as-artwork |
| Vercel CLI (`vercel --prod`) | Deployment — authenticated via device-flow OAuth in-terminal, no manual token setup needed |
| Playwright (installed ad hoc for this project) | Headless browser verification — screenshots + console-error checks before every deploy, not just "it builds" |
| Browser "Add to Home Screen" (PWA manifest + iOS meta tags) | Gets the app onto a phone with zero App Store involvement or cost |

## Installed but not yet active (need a Claude Code restart)
| Tool | Notes |
|---|---|
| `find-skills` (vercel-labs/skills) | Installed early in this session; still not registered as of the redesign pass |
| `ui-ux-pro-max` plugin (nextlevelbuilder/ui-ux-pro-max-skill) | Installed via `claude plugin marketplace add` + `claude plugin install`; unfamiliar publisher, not independently vetted — worth keeping an eye on once active |

## Considered, not installed
| Tool | Why not |
|---|---|
| `ecc` marketplace (affaan-m/ecc) | A single mega-plugin bundling 67 agents, 271 skills, and hooks — not UI/UX-specific despite how it was introduced, individual unverified publisher, and hooks run without per-action confirmation. Registered as a marketplace source but nothing installed from it. |

## Image sourcing (Cooklist-inspired redesign)
Real food photography, one verified Unsplash photo per dish category (not per individual recipe, to keep sourcing tractable): soup, beef, drumstick, fish, sandwich, wheat, salad, egg, pizza, citrus. Each URL was fetched for its real CDN address and confirmed with a `curl` HTTP 200 check before being committed — see `fridge-app/src/lib/theme.ts`. Each `<img>` has an `onError` handler that falls back to the effort-gradient + line-icon treatment from the original design, so a dead image link degrades gracefully instead of breaking the card.

## Available in this Claude Code session, relevant if needed later
| Tool | Relevance |
|---|---|
| `vercel:deploy`, `vercel:env`, `vercel:status` skills | Deployment and environment management for Phase 0 and beyond |
| `vercel:shadcn` skill | Pre-built accessible component patterns, if Phase 1 UI grows beyond hand-rolled Tailwind components |
| Figma MCP (`mcp__claude_ai_Figma__*`) | Could generate or sync visual mockups from the app, or vice versa, if a more formal design pass is wanted later |
| `find-skills` (vercel-labs/skills) | Installed this session but not yet active — needs a Claude Code restart to register. Re-run a search once active to discover any additional relevant skills for this project. |
| `superpowers:writing-plans`, `superpowers:test-driven-development`, `superpowers:systematic-debugging` | Process skills for Phase 1+, once we're writing real backend/integration code with tests |

## Not available as MCP connectors in this session — need direct API integration instead
None of Google Calendar, WHOOP, Apple HealthKit, or Spoonacular exist as connectable MCP Apps here. They get wired up as direct API calls in the app/backend code, not through a connector picker.

| API | What it's for | Access notes |
|---|---|---|
| Google Calendar API | Read-only free/busy + event data to compute tonight's time budget | OAuth2; standard Google Cloud project + consent screen setup |
| Spoonacular API | `findByIngredients` (recipe suggestions from what you have) + nutrition data | API key, generous free tier sufficient for portfolio-scale traffic |
| WHOOP API | Recovery, sleep, strain data | OAuth2; requires registering as a WHOOP developer and getting approved — not instant, plan for lead time |
| Apple HealthKit | Steps, sleep, workouts, etc. from iOS Health app | **Native-only.** Not reachable from any web app or PWA. Requires a native iOS app or a React Native bridge library (e.g. `react-native-health`) once we migrate to Expo in Phase 1 |
| Supabase | Auth, Postgres database, Edge Functions | Free tier sufficient for this project's scale; service-role keys stay server-side only |

## Design tools
- Figma MCP, available in this session, for mockups/diagrams if a dedicated visual design pass is wanted before Phase 1 UI work.
- No dedicated design tool was used for Phase 0 — design decisions were made directly in code (see `design.md`) since the prototype needed to exist today, not be mocked up first.

## Process: "loops" and prompt engineering
Mentioned as a future need, intentionally deferred:
- **`/loop` skill** — useful once there's a recurring task to automate (e.g., periodically re-checking calendar sync health, or running a scheduled regression check on the recommendation engine). Phase 0 has no recurring task to automate yet.
- **Prompt engineering** — relevant once the recommendation engine (or any LLM-based ranking/explanation step) is real. Phase 0's "reasoning line" on each suggestion card is static mock copy, not LLM-generated, so there's nothing to prompt-engineer yet. Revisit in Phase 1 if the scorer or its explanation text moves from rule-based to LLM-based.
