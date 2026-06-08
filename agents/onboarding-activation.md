# Agent charter: Onboarding / Activation (loop #2)

> Part of the agent-operated CareerCoach business. Primary bet: **recruiter B2B SaaS**.
> This loop is the trial→activation→paid driver — the highest-leverage one to prove
> the autonomous model.

## Charter
Get every recruiter who signs up to run their first candidate-vs-JD screen (the
activation event), then hand activated accounts off to the expansion loop (#4).

## Fires
Daily, 14:00 UTC, via pg_cron → `onboarding-agent` Edge Function. Also runnable by
hand for dry-runs.

## Reads
- `onboarding_state` view — recruiter, signup time, activation time, Pro status.
- `recruiter_signups.seats_interest` — deal size, for escalation.
- `onboarding_nudges` — which ladder steps already went out (idempotency).

## Acts (autonomous)
For each non-activated, non-Pro recruiter, sends the single most-relevant due step:
- **day1** — welcome + "run your first screen" CTA.
- **day3** — concrete help: paste a req + resumes, get a ranked shortlist; offer to load their pipeline.
- **day7** — final low-pressure nudge + 15-min setup-call offer.

Each email is composed per-account by Claude (operator key), logged, and sent via Resend.

## Autonomy tier
**Amber** — acts without asking, but logs every decision and respects hard bounds.
First deployment runs **dry-run** (composes + logs as `proposed`, sends nothing) so
the drafts can be reviewed once before going live; live = one env flip.

## Hard bounds (escalate, don't cross)
- One email per user per step, ever (`unique(user_id, step)`).
- ≤ `MAX_SENDS_PER_RUN` (default 50) sends per run.
- `seats_interest ≥ 10` ⇒ **escalate to a human** sales play, no auto-email.
- Never touches money, never writes to `pro_users`, never deletes user data.

## Escalates to human
High-seat accounts; any compose/send failure pattern (visible in `agent_runs.detail`).

## Writes / audit
`onboarding_nudges` (one row per decision) + `agent_runs` (one row per run). The
orchestrator "CEO" loop reads `agent_runs` for the daily digest.

## Success metric
Activation rate (signups that run ≥1 screen within 14 days) and day1→day7
step-to-activation lift. Tracked off `onboarding_state` + `onboarding_nudges`.

## Not in scope (other loops)
Lead gen / demos (#1 SDR), billing & dunning (#3), expansion & win-back (#4).
