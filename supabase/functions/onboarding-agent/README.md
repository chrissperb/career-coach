# onboarding-agent (loop #2)

Autonomous onboarding/activation loop for the recruiter B2B funnel. Walks recruiters
who signed up but haven't run their first candidate screen up a `day1 → day3 → day7`
email ladder, one personalized step at a time, never repeating a step.

**Safe by default.** With no extra config it runs in **dry-run**: it composes each
email and records it in `public.onboarding_nudges` as `proposed`, but sends nothing.
Read that table to review the agent's judgment, then flip one env var to go live.

## 1. Apply the schema

```sql
-- in the Supabase SQL editor, run:
supabase/migrations/0005_onboarding.sql
```

Creates `recruiter_signups`, `agent_runs`, `onboarding_nudges`, and the
`onboarding_state` view.

## 2. Wire the app (one line at recruiter sign-up)

When a user signs up as a recruiter, upsert a row so the agent can see them:

```js
await supabase.from('recruiter_signups').upsert({
  user_id: user.id, email: user.email, company, seats_interest, source: 'linkedin',
})
```

Activation is detected automatically: the first row a user writes to `analyses`
(their first screen) sets `activated_at`, and they drop out of the funnel.

## 3. Deploy

```bash
npx supabase@latest functions deploy onboarding-agent \
  --project-ref ydsznwwfaxsslpvkxcjl --no-verify-jwt
```

## 4. Secrets

```bash
npx supabase@latest secrets set \
  ONBOARDING_TRIGGER_SECRET=<random-string> \
  RESEND_API_KEY=<resend-key> \
  ONBOARDING_FROM="Career Coach <hello@fefoabreu.me>"
# TRIAL_ANTHROPIC_KEY already set is reused for composing; set
# ONBOARDING_ANTHROPIC_KEY to override. SUPABASE_URL / SERVICE_ROLE_KEY are injected.
```

Stays in dry-run until you add:

```bash
npx supabase@latest secrets set ONBOARDING_LIVE=true
```

## 5. Dry-run it now

```bash
curl -X POST "$SUPABASE_URL/functions/v1/onboarding-agent" \
  -H "x-trigger-secret: $ONBOARDING_TRIGGER_SECRET" \
  -H "content-type: application/json" -d '{"dry_run": true}'
```

Returns `{considered, acted, escalated, summary, detail}`. Inspect the drafts:

```sql
select step, status, subject, body from public.onboarding_nudges order by decided_at desc;
```

## 6. Schedule (pg_cron + pg_net) — daily 14:00 UTC

```sql
select cron.schedule('onboarding-agent-daily', '0 14 * * *', $$
  select net.http_post(
    url     := 'https://ydsznwwfaxsslpvkxcjl.supabase.co/functions/v1/onboarding-agent',
    headers := '{"content-type":"application/json","x-trigger-secret":"<random-string>"}'::jsonb,
    body    := '{}'::jsonb
  );
$$);
```

## Policy bounds (env)

| Var | Default | Meaning |
|---|---|---|
| `ONBOARDING_LIVE` | unset (dry) | `true` actually sends email |
| `ONBOARDING_MAX_PER_RUN` | 50 | max sends per run (blast-radius cap) |
| `ONBOARDING_ESCALATE_SEATS` | 10 | seats_interest ≥ this ⇒ escalate to a human, no auto-email |
| `ONBOARDING_TRIGGER_SECRET` | — | required `x-trigger-secret` header |

## Audit

Every run writes one `agent_runs` row (counts + `detail` jsonb) — the source the
orchestrator "CEO" loop reads for the daily digest.
