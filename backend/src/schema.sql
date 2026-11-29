create extension if not exists vector with schema extensions;

create table if not exists public.recipes (
  id bigint primary key,
  title text not null,
  characteristic_text text not null,
  metadata jsonb not null default '{}'::jsonb,
  constraint recipes_metadata_is_object
    check (jsonb_typeof(metadata) = 'object')
);

alter table public.recipes enable row level security;

revoke all on table public.recipes from public, anon, authenticated;
grant select, insert, update, delete on table public.recipes to service_role;
