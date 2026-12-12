begin;

create table if not exists public.conversations (
  id uuid primary key,
  token_hash text,
  last_activity timestamptz not null default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_id_id_idx
  on public.messages (conversation_id, id);

create table if not exists public.conversation_summaries (
  conversation_id uuid primary key,
  summary text not null,
  last_message_id bigint not null,
  updated_at timestamptz not null default now()
);

alter table public.messages enable row level security;
alter table public.conversation_summaries enable row level security;

revoke all on table public.messages, public.conversation_summaries
  from public, anon, authenticated;
grant select, insert, update, delete
  on table public.messages, public.conversation_summaries
  to service_role;

revoke all on sequence public.messages_id_seq
  from public, anon, authenticated;
grant usage, select on sequence public.messages_id_seq
  to service_role;

-- Existing conversations have no trusted session token.
-- Keep their original activity date for retention, but deny further access.
insert into public.conversations (id, last_activity)
select conversation_id, max(activity)
from (
  select conversation_id, created_at as activity from public.messages
  union all
  select conversation_id, updated_at as activity from public.conversation_summaries
) as previous_conversations
group by conversation_id
on conflict (id) do nothing;

alter table public.messages drop constraint if exists messages_conversation_id_fkey;
alter table public.messages add constraint messages_conversation_id_fkey
  foreign key (conversation_id) references public.conversations(id) on delete cascade;

alter table public.conversation_summaries
  drop constraint if exists conversation_summaries_conversation_id_fkey;
alter table public.conversation_summaries
  add constraint conversation_summaries_conversation_id_fkey
  foreign key (conversation_id) references public.conversations(id) on delete cascade;

alter table public.conversations enable row level security;
revoke all on table public.conversations from public, anon, authenticated;
grant select, insert, update, delete on table public.conversations to service_role;

create index if not exists conversations_last_activity_idx
  on public.conversations (last_activity);

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'delete-expired-recipe-conversations',
  '0 3 * * *',
  $$delete from public.conversations
    where last_activity <= now() - interval '30 days'$$
);

commit;
