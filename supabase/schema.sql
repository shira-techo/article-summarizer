-- One row per summarized article.
create table if not exists public.summaries (
  id          bigint generated always as identity primary key,
  url         text        not null,
  title       text,
  summary     text        not null,
  created_at  timestamptz not null default now()
);

create index if not exists summaries_created_at_idx on public.summaries (created_at desc);

-- Row Level Security on, with no policies: the public (anon) key can read or write nothing.
-- Only the server, holding the secret key, can touch this table.
alter table public.summaries enable row level security;
