-- Résumé library: résumés the user uploaded, fetched, pasted, or built, kept so
-- they can be re-applied to new job descriptions. Synced for signed-in users.
create table if not exists public.resumes (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.resumes enable row level security;

create policy "own resumes select" on public.resumes
  for select using (auth.uid() = user_id);
create policy "own resumes insert" on public.resumes
  for insert with check (auth.uid() = user_id);
create policy "own resumes update" on public.resumes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own resumes delete" on public.resumes
  for delete using (auth.uid() = user_id);
