create table kitchens (
  id uuid primary key,
  name text not null check (length(name) between 1 and 60),
  preferences jsonb not null,
  created_at timestamptz not null default now()
);

-- Every way into a kitchen. Only a SHA-256 of each key is stored.
create table access_keys (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  kind text not null check (kind in ('session', 'invite', 'recovery', 'api', 'feed')),
  hash text not null unique,
  label text not null default '',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index access_keys_kitchen on access_keys (kitchen_id, kind);

create table pantry_items (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  ingredient_id text,
  name text not null check (length(name) between 1 and 80),
  place text not null check (place in ('fridge', 'freezer', 'cupboard')),
  amount text check (length(amount) <= 40),
  use_by date,
  added_on date not null,
  created_at timestamptz not null default now()
);
create index pantry_items_kitchen on pantry_items (kitchen_id, use_by);

create table planned_meals (
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  day date not null,
  recipe_id text not null,
  serves smallint not null check (serves between 1 and 20),
  cooked boolean not null default false,
  primary key (kitchen_id, day)
);

create table cooked_meals (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  recipe_id text not null,
  day date not null,
  created_at timestamptz not null default now()
);
create index cooked_meals_kitchen on cooked_meals (kitchen_id, day desc);

-- 'plan' rows are rebuilt from the week's dinners. 'dismissed' keeps one the cook removed from coming back.
create table grocery_items (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  ingredient_id text,
  name text not null check (length(name) between 1 and 80),
  amount text,
  origin text not null check (origin in ('plan', 'manual')),
  got boolean not null default false,
  dismissed boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index grocery_items_planned on grocery_items (kitchen_id, ingredient_id) where origin = 'plan';
create index grocery_items_kitchen on grocery_items (kitchen_id);

create table outcomes (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  ingredient_id text,
  name text not null,
  outcome text not null check (outcome in ('used', 'tossed')),
  day date not null
);
create index outcomes_kitchen on outcomes (kitchen_id, day desc);

create table saved_recipes (
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  recipe_id text not null,
  primary key (kitchen_id, recipe_id)
);

create table products (
  barcode text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

create table rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (bucket, window_start)
);
