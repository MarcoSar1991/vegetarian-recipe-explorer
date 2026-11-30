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
