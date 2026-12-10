-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists ig_handled (
  id text primary key,
  created_at timestamptz not null default now()
);

create table if not exists ig_state (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

create table if not exists ig_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text,
  username text,
  user_id text,
  text text,
  rule text,
  result text,   -- sent | dry_run | skipped | error
  error text
);
create index if not exists ig_events_recent on ig_events (created_at desc);
create index if not exists ig_events_user on ig_events (user_id, rule, result, created_at);

-- Only the server (service role key) touches these tables.
alter table ig_handled enable row level security;
alter table ig_state enable row level security;
alter table ig_events enable row level security;
