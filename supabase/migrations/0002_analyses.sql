-- Cross-device analysis history (Pro, signed-in users). One row per analysis per user.
create table if not exists public.analyses (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.analyses enable row level security;

create policy "own analyses select" on public.analyses
  for select using (auth.uid() = user_id);
create policy "own analyses insert" on public.analyses
  for insert with check (auth.uid() = user_id);
create policy "own analyses update" on public.analyses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own analyses delete" on public.analyses
  for delete using (auth.uid() = user_id);
