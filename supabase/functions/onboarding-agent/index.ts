// Onboarding/Activation agent (loop #2). Finds recruiters who signed up but have
// not yet run their first candidate screen, and walks them up a day1/day3/day7
// nudge ladder — one personalized email per step, never twice (idempotent via the
// unique(user_id, step) constraint on onboarding_nudges).
//
// SAFE BY DEFAULT: it sends nothing unless ONBOARDING_LIVE=true AND a RESEND_API_KEY
// is configured. Otherwise every decision is written to onboarding_nudges as
// 'proposed' so you can read exactly what the agent would have sent before going
// live. Pass {"dry_run": true} in the body to force a no-send run even when live.
//
// Trigger: POST from pg_cron (see README) or by hand. Deploy with verify_jwt=false
// and protect it with a shared secret in the x-trigger-secret header.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const MODEL = 'claude-sonnet-4-6'
const ANTHROPIC_KEY = Deno.env.get('ONBOARDING_ANTHROPIC_KEY') ?? Deno.env.get('TRIAL_ANTHROPIC_KEY')!
const RESEND_KEY = Deno.env.get('RESEND_API_KEY')
const FROM = Deno.env.get('ONBOARDING_FROM') ?? 'Career Coach <hello@fefoabreu.me>'
const LIVE = Deno.env.get('ONBOARDING_LIVE') === 'true'
const TRIGGER_SECRET = Deno.env.get('ONBOARDING_TRIGGER_SECRET')

// Hard limits — the agent's policy bounds. It escalates instead of crossing them.
const MAX_SENDS_PER_RUN = Number(Deno.env.get('ONBOARDING_MAX_PER_RUN') ?? '50')
const ESCALATE_SEATS = Number(Deno.env.get('ONBOARDING_ESCALATE_SEATS') ?? '10')

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), { status, headers: { 'content-type': 'application/json' } })

// The ladder, newest-first: a catch-up run that missed firings sends only the
// single most-relevant step rather than blasting all three at once.
const LADDER = [
  { step: 'day7', minDays: 7 },
  { step: 'day3', minDays: 3 },
  { step: 'day1', minDays: 1 },
]

const GOAL: Record<string, string> = {
  day1: 'Get them to run their very first candidate-vs-JD screen in Recruiter Mode — the core aha moment. Friendly welcome + one clear CTA.',
  day3: 'They still have not activated. Offer concrete help: paste one open req plus a few resumes and the tool ranks them in seconds. Offer to load their pipeline for them.',
  day7: 'Final automated activation nudge. Short and low-pressure, one CTA, plus an offer to hop on a 15-minute setup call. Make clear this is the last automated check-in.',
}

function emailPrompt(c: { email: string; company: string | null; daysSince: number }, step: string) {
  return `You are the lifecycle email writer for Career Coach, a B2B SaaS that lets recruiters screen candidates against a job description in seconds — rank a whole pipeline and auto-generate structured interview kits. Write a SHORT activation email to a recruiter who signed up but has not yet run their first screen.

RECRUITER:
- Company: ${c.company || '(unknown)'}
- Days since signup: ${c.daysSince}
- Ladder step: ${step}

GOAL OF THIS EMAIL: ${GOAL[step]}

Rules: warm, concise, peer-to-peer B2B tone (never salesy or pushy). 90 words max. Exactly one clear call-to-action linking to https://fefoabreu.me/career-coach/ . Do not invent facts or fake personalization beyond the company name. Plain-text body only (no markdown, no images).

Return ONLY valid JSON: {"subject":"","body":""}`
}

async function callClaude(prompt: string) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 600, messages: [{ role: 'user', content: prompt }] }),
  })
  if (!res.ok) throw new Error(`Anthropic ${res.status}`)
  const data = await res.json()
  const text = (data.content || []).map((b: any) => b.text || '').join('')
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('no JSON in model response')
  return JSON.parse(m[0]) as { subject: string; body: string }
}

async function sendEmail(to: string, subject: string, text: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${RESEND_KEY}` },
    body: JSON.stringify({ from: FROM, to, subject, text }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null)
  if (req.method !== 'POST') return json({ detail: 'POST only' }, 405)
  if (TRIGGER_SECRET && req.headers.get('x-trigger-secret') !== TRIGGER_SECRET)
    return json({ detail: 'forbidden' }, 403)

  const reqBody = await req.json().catch(() => ({}))
  // Live only when explicitly enabled AND a mailer exists AND this run wasn't forced dry.
  const dryRun = reqBody.dry_run === true || !LIVE || !RESEND_KEY

  // 1. Pull recruiters who have NOT activated and are NOT already Pro.
  const { data: states, error } = await admin
    .from('onboarding_state')
    .select('user_id,email,company,signed_up_at,activated_at,is_pro')
    .is('activated_at', null)
    .eq('is_pro', false)
  if (error) return json({ detail: error.message }, 500)

  const ids = (states ?? []).map((s) => s.user_id)
  const seatsById: Record<string, number> = {}
  const sentByUser: Record<string, Set<string>> = {}
  if (ids.length) {
    const [{ data: sg }, { data: ns }] = await Promise.all([
      admin.from('recruiter_signups').select('user_id,seats_interest').in('user_id', ids),
      admin.from('onboarding_nudges').select('user_id,step').in('user_id', ids),
    ])
    for (const r of sg ?? []) seatsById[r.user_id] = r.seats_interest ?? 0
    for (const n of ns ?? []) (sentByUser[n.user_id] ??= new Set()).add(n.step)
  }

  // Open the run row first so each nudge can reference it.
  const { data: run } = await admin
    .from('agent_runs').insert({ agent: 'onboarding-activation', dry_run: dryRun }).select('id').single()

  const detail: unknown[] = []
  let considered = 0, acted = 0, escalated = 0

  for (const s of states ?? []) {
    const daysSince = Math.floor((Date.now() - new Date(s.signed_up_at).getTime()) / 86400000)
    const done = sentByUser[s.user_id] ?? new Set<string>()
    const due = LADDER.find((l) => daysSince >= l.minDays && !done.has(l.step))
    if (!due) continue
    considered++

    // RED action: big accounts go to a human play, never an auto-email.
    if ((seatsById[s.user_id] ?? 0) >= ESCALATE_SEATS) {
      await admin.from('onboarding_nudges').insert({
        user_id: s.user_id, step: due.step, status: 'skipped',
        subject: '(escalated to human — high-seat account)', agent_run_id: run?.id,
      })
      escalated++
      detail.push({ user: s.email, step: due.step, action: 'escalated' })
      continue
    }

    if (acted >= MAX_SENDS_PER_RUN) { detail.push({ note: 'per-run cap reached' }); break }

    let composed: { subject: string; body: string }
    try {
      composed = await callClaude(emailPrompt({ email: s.email, company: s.company, daysSince }, due.step))
    } catch (e) {
      detail.push({ user: s.email, step: due.step, action: 'compose-failed', error: String(e) })
      continue
    }

    let status = 'proposed'
    if (!dryRun) {
      try { await sendEmail(s.email, composed.subject, composed.body); status = 'sent' }
      catch (e) { status = 'failed'; detail.push({ user: s.email, error: String(e) }) }
    }

    await admin.from('onboarding_nudges').insert({
      user_id: s.user_id, step: due.step, status,
      subject: composed.subject, body: composed.body, agent_run_id: run?.id,
      sent_at: status === 'sent' ? new Date().toISOString() : null,
    })
    acted++
    detail.push({ user: s.email, step: due.step, action: status })
  }

  const summary = `${dryRun ? 'DRY-RUN' : 'LIVE'}: considered ${considered}, acted ${acted}, escalated ${escalated}`
  if (run?.id) await admin.from('agent_runs').update({ considered, acted, escalated, summary, detail }).eq('id', run.id)

  return json({ dry_run: dryRun, considered, acted, escalated, summary, detail })
})
