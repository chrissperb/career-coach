-- Lifetime Pro entitlement. Written ONLY by the payment webhooks (service role);
-- the owner can read their own row. No client write policies on purpose.
create table if not exists public.pro_users (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  since    timestamptz not null default now(),
  provider text
);

alter table public.pro_users enable row level security;

create policy "own pro select" on public.pro_users
  for select using (auth.uid() = user_id);
