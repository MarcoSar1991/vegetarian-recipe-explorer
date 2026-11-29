alter table public.recipes
  add column if not exists embedding extensions.vector(1536);

create or replace function public.match_recipes(
  query_embedding extensions.vector(1536),
  match_limit integer default 3
)
returns table (
  id bigint,
  title text,
  characteristic_text text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    recipes.id,
    recipes.title,
    recipes.characteristic_text,
    recipes.metadata,
    1 - (recipes.embedding <=> query_embedding) as similarity
  from public.recipes
  where recipes.embedding is not null
    and recipes.metadata @> '{"vegan": true}'::jsonb
  order by recipes.embedding <=> query_embedding
  limit greatest(1, least(coalesce(match_limit, 3), 10));
$$;

revoke all on function public.match_recipes(extensions.vector, integer)
  from public, anon, authenticated;
grant execute on function public.match_recipes(extensions.vector, integer)
  to service_role;
