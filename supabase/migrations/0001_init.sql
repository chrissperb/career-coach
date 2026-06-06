-- Per-user encrypted secret (zero-knowledge: only ciphertext is ever stored).
create table if not exists public.user_secrets (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  provider       text not null,
  model          text not null,
  key_ciphertext text not null,
  key_iv         text not null,
  key_salt       text not null,
  updated_at     timestamptz not null default now()
);

alter table public.user_secrets enable row level security;

-- Each user may only read/write their own row.
create policy "own secret select" on public.user_secrets
  for select using (auth.uid() = user_id);
create policy "own secret insert" on public.user_secrets
  for insert with check (auth.uid() = user_id);
create policy "own secret update" on public.user_secrets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own secret delete" on public.user_secrets
  for delete using (auth.uid() = user_id);

-- Free-trial usage counters (written only by the Edge Function via the service role).
create table if not exists public.trial_usage (
  identity   text not null,
  day        date not null,
  analyses   int  not null default 0,
  tokens     int  not null default 0,
  primary key (identity, day)
);

-- RLS on with no policies → no client access; only the service role can touch it.
alter table public.trial_usage enable row level security;
