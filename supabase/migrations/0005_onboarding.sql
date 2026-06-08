-- Onboarding/Activation agent (loop #2): drives recruiter trial → activation → paid.
-- The agent runs server-side with the service role; these tables are its memory and
-- audit trail. No client write policies on purpose — only the Edge Function writes.

-- 1. Recruiter signups the app records at sign-up (role flag + sales context). The
--    agent reads this to tell B2B recruiters apart from candidates, and to know how
--    big a deal each one is (seats_interest drives human escalation vs auto-nudge).
create table if not exists public.recruiter_signups (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  email          text,
  company        text,
  seats_interest int,
  source         text,                       -- 'linkedin' | 'website' | 'demo' | ...
  created_at     timestamptz not null default now()
);

alter table public.recruiter_signups enable row level security;

create policy "own signup select" on public.recruiter_signups
  for select using (auth.uid() = user_id);
create policy "own signup insert" on public.recruiter_signups
  for insert with check (auth.uid() = user_id);

-- 2. Audit log: one row per agent run (any agent), so the orchestrator "CEO" loop
--    can produce a daily digest and every action is traceable. Service-role only.
create table if not exists public.agent_runs (
  id          bigint generated always as identity primary key,
  agent       text not null,                 -- 'onboarding-activation'
  ran_at      timestamptz not null default now(),
  dry_run     boolean not null default true,
  considered  int not null default 0,
  acted       int not null default 0,
  escalated   int not null default 0,
  summary     text,
  detail      jsonb
);

alter table public.agent_runs enable row level security;  -- no policies: service-role only

-- 3. The nudge ladder log. One row per (user, step); the unique constraint is the
--    idempotency guard — a given step is never sent twice no matter how often the
--    loop fires. status: proposed (dry-run) | sent | skipped (escalated) | failed.
create table if not exists public.onboarding_nudges (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  step         text not null,                -- 'day1' | 'day3' | 'day7'
  channel      text not null default 'email',
  status       text not null default 'proposed',
  subject      text,
  body         text,
  agent_run_id bigint references public.agent_runs (id),
  decided_at   timestamptz not null default now(),
  sent_at      timestamptz,
  unique (user_id, step)
);

alter table public.onboarding_nudges enable row level security;

create policy "own nudges select" on public.onboarding_nudges
  for select using (auth.uid() = user_id);

-- 4. Activation view the agent reads: who is a recruiter, when they signed up,
--    whether they've activated (ran ≥1 analysis = a candidate-vs-JD screen), and
--    whether they upgraded to Pro. activated_at NULL = not activated yet.
create or replace view public.onboarding_state as
select
  r.user_id,
  coalesce(r.email, u.email)                                                      as email,
  r.company,
  r.created_at                                                                    as signed_up_at,
  (select min(a.updated_at) from public.analyses a where a.user_id = r.user_id)   as activated_at,
  (p.user_id is not null)                                                         as is_pro
from public.recruiter_signups r
join auth.users u            on u.id = r.user_id
left join public.pro_users p on p.user_id = r.user_id;

-- Run as the caller (not the view owner) so RLS on the base tables applies and the
-- view is NOT readable via the public anon key. The agent uses the service role,
-- which bypasses RLS and still sees everyone.
alter view public.onboarding_state set (security_invoker = on);
