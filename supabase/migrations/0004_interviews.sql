-- Interview Tracker (free): saved Live Interview sessions, synced for signed-in users.
create table if not exists public.interviews (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.interviews enable row level security;

create policy "own interviews select" on public.interviews
  for select using (auth.uid() = user_id);
create policy "own interviews insert" on public.interviews
  for insert with check (auth.uid() = user_id);
create policy "own interviews update" on public.interviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own interviews delete" on public.interviews
  for delete using (auth.uid() = user_id);
