-- The Landing Zone public wall: everyone's landed-job announcements, readable
-- by all visitors. Writes go exclusively through the trial Edge Function
-- (service role) — validated, rate-limited per identity, and stamped with an
-- approved flag so a bad entry can be hidden with one SQL update.
create table if not exists public.landing_wall (
  id         text primary key,
  user_id    uuid references auth.users (id) on delete set null,
  identity   text not null,               -- account id or hashed IP (rate limiting / moderation)
  data       jsonb not null,              -- { name, initials, avatarBg, jobTitle, company, landedAt, quote?, linkedin, hof }
  approved   boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists landing_wall_created_idx on public.landing_wall (created_at desc);
create index if not exists landing_wall_identity_day_idx on public.landing_wall (identity, created_at);

alter table public.landing_wall enable row level security;

-- Anyone (anon included) can read approved entries; nobody writes directly —
-- inserts happen via the Edge Function's service role, which bypasses RLS.
create policy "wall public read" on public.landing_wall
  for select using (approved);
