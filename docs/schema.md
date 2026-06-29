# Schema — "Forkcast"

## Phase 0 (current): TypeScript mock types
No database exists yet. The shape of the data is defined in `fridge-app/src/data/mock.ts` and acts as the contract the real schema below must satisfy.

```ts
type PantryItem = { id: string; name: string; addedDaysAgo: number }
type Suggestion = {
  id: string; title: string; minutes: number; calories: number
  costEstimate: number; color: string; emoji: string; usesFromPantry: string[]
}
type BudgetItem = { id: string; name: string; price: number; section: string; checked: boolean }
```

## Phase 1–3 (planned): Supabase Postgres schema

```sql
-- extends Supabase auth.users
create table profiles (
  user_id uuid primary key references auth.users(id),
  display_name text,
  timezone text not null default 'UTC',
  household_size int not null default 1,
  weekly_budget numeric(10,2),
  created_at timestamptz not null default now()
);

-- low-friction pantry state; no quantity precision by design (see PRD non-goals)
create table pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(user_id),
  ingredient_name text not null,
  added_at timestamptz not null default now(),
  expires_estimate_at timestamptz, -- auto-computed shelf-life guess; item is treated as stale/gone past this
  confirmed_at timestamptz         -- last time user confirmed "still around"
);

-- OAuth connections, one row per provider per user
create table external_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(user_id),
  provider text not null check (provider in ('google_calendar', 'whoop', 'apple_health')),
  access_token text not null,   -- encrypted at rest via Supabase Vault
  refresh_token text,
  expires_at timestamptz,
  connected_at timestamptz not null default now(),
  unique (user_id, provider)
);

-- daily-computed cache so we don't hit Google Calendar on every screen load
create table evening_windows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(user_id),
  for_date date not null,
  free_from timestamptz,
  time_budget_minutes int,
  tier text check (tier in ('tight', 'moderate', 'relaxed')),
  computed_at timestamptz not null default now(),
  unique (user_id, for_date)
);

-- feedback signal for the recommendation engine
create table suggestion_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(user_id),
  for_date date not null,
  recipe_external_id text not null, -- Spoonacular recipe id
  title text not null,
  status text not null check (status in ('shown', 'accepted', 'dismissed')),
  created_at timestamptz not null default now()
);

-- approximate shopping list / budget tracking
create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(user_id),
  name text not null,
  section text,
  price_estimate numeric(10,2),
  checked boolean not null default false,
  added_at timestamptz not null default now()
);

-- Phase 2: dietary needs as profile data, not an external integration
create table dietary_profile (
  user_id uuid primary key references profiles(user_id),
  allergies text[] default '{}',
  restrictions text[] default '{}', -- e.g. 'vegetarian', 'low-carb'
  daily_calorie_target int,
  updated_at timestamptz not null default now()
);
```

### Notes
- `pantry_items.expires_estimate_at` is the schema-level expression of the "decaying signal, not a maintained inventory" design decision — staleness is computed, not manually tracked.
- `external_connections` holds tokens for all three providers in one table because the access pattern (look up by user + provider, refresh, revoke) is identical; splitting into three tables would just be repetition without behavioral difference.
- No table stores live per-store inventory or pricing — that data isn't ours to store, only to estimate (see PRD non-goals).
