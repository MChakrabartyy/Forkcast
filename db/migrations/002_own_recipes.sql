-- Recipes a kitchen wrote or copied in. Only that kitchen can see them.
-- The text is kept as typed, and read into foods and amounts each time, so a better reader improves old recipes too.
create table kitchen_recipes (
  id uuid primary key,
  kitchen_id uuid not null references kitchens(id) on delete cascade,
  draft jsonb not null,
  created_at timestamptz not null default now()
);
create index kitchen_recipes_kitchen on kitchen_recipes (kitchen_id);
