-- "I landed the job" reports (pay it forward): synced for signed-in users,
-- mirroring the interviews table shape. Feeds the Landing Zone cork board.
create table if not exists public.landed_reports (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.landed_reports enable row level security;

create policy "own landed select" on public.landed_reports
  for select using (auth.uid() = user_id);
create policy "own landed insert" on public.landed_reports
  for insert with check (auth.uid() = user_id);
create policy "own landed update" on public.landed_reports
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own landed delete" on public.landed_reports
  for delete using (auth.uid() = user_id);
