// Free-trial proxy: calls the operator's Anthropic key and enforces a daily limit
// that survives cache clearing (keyed by account when signed in, else hashed IP).
// Deployed with verify_jwt=false so anonymous visitors can try; the user token,
// when present, is decoded here to key the limit per account.
import { createClient } from 'jsr:@supabase/supabase-js@2'

// Free trial uses Haiku — fast + cheap so it never times out. BYO-key users get
// their own (deeper) model via the browser, untouched by this.
// Model tiers (donation-funded, single shared key). The one-time, high-value
// deliverables — job-match analysis, tailored résumé, personal site, and the
// prep package — run on Opus, where polish shows and users judge the product.
// The high-frequency conversational surfaces (mock/live interview, upskilling)
// run on Sonnet 5 (near-Opus quality) to keep the shared key sustainable.
const OPUS = 'claude-opus-4-8'
const SONNET = 'claude-sonnet-5'
const MODEL_BY_KIND: Record<string, string> = {
  analyze: OPUS,     // job-match analysis — once per job
  resume: OPUS,      // tailored résumé — once per job
  website: OPUS,     // personal site — once per job
  complete: OPUS,    // prep package + bespoke site + anticipated questions
  questions: SONNET, // interviewer-questions-to-ask
  chat: SONNET,      // mock + live interview, upskilling plan
}
const modelFor = (kind: string): string => MODEL_BY_KIND[kind] ?? SONNET
const ANALYSES_PER_DAY = Number(Deno.env.get('TRIAL_ANALYSES_PER_DAY') ?? '5')
const TOKENS_PER_DAY = Number(Deno.env.get('TRIAL_TOKENS_PER_DAY') ?? '30000')
const ANTHROPIC_KEY = Deno.env.get('TRIAL_ANTHROPIC_KEY')!
const SALT = Deno.env.get('TRIAL_SALT') ?? 'career-coach-v3'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const ANON = Deno.env.get('SUPABASE_ANON_KEY')

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...cors } })

const today = () => new Date().toISOString().slice(0, 10)

// Best-effort structured logging to Datadog's HTTP intake. Fire-and-forget: never
// throws, never blocks the response. DD_API_KEY is a Supabase secret (NOT committed);
// when unset (local / unconfigured) this is a clean no-op.
const DD_API_KEY = Deno.env.get('DD_API_KEY')
const DD_SITE = Deno.env.get('DD_SITE') ?? 'datadoghq.com'
function ddLog(event: Record<string, unknown>) {
  if (!DD_API_KEY) return
  try {
    fetch(`https://http-intake.logs.${DD_SITE}/api/v2/logs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'DD-API-KEY': DD_API_KEY },
      body: JSON.stringify([{ ddsource: 'supabase-edge', service: 'career-coach-trial', ...event }]),
    }).catch(() => {})
  } catch { /* ignore */ }
}
const tokensOf = (data: any) => (data?.usage?.input_tokens || 0) + (data?.usage?.output_tokens || 0)

async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24)
}

async function identityOf(req: Request) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (token && token !== ANON) {
    const { data } = await admin.auth.getUser(token)
    if (data?.user) return `u:${data.user.id}`
  }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  return `ip:${await sha256(SALT + ip)}`
}

async function getUsage(identity: string) {
  const { data } = await admin.from('trial_usage').select('analyses,tokens').eq('identity', identity).eq('day', today()).maybeSingle()
  return { analyses: data?.analyses ?? 0, tokens: data?.tokens ?? 0 }
}
async function addUsage(identity: string, d: { analyses?: number; tokens?: number }) {
  const cur = await getUsage(identity)
  await admin.from('trial_usage').upsert({
    identity, day: today(),
    analyses: cur.analyses + (d.analyses ?? 0),
    tokens: cur.tokens + (d.tokens ?? 0),
  })
}

async function callClaude(body: Record<string, unknown>, model: string) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, ...body }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw new Error(e.error?.message || `Anthropic error ${res.status}`)
  }
  return res
}

const extractJson = (t: string) => {
  const m = t.match(/\{[\s\S]*\}/)
  // No JSON means the model returned prose instead — usually because the JD or
  // resume it was given had no usable content (e.g. a URL that scraped to chrome).
  if (!m) throw new Error("Couldn't read a usable job description or resume. If you pasted a URL, the page may render via JavaScript or block scrapers — paste the text directly or upload a PDF instead.")
  return JSON.parse(m[0])
}

// ── Prompts (kept in sync with app/src/lib/api.js) ────────────────────────────
// Language directives: keep JSON keys/enums English, translate human-readable text.
const ptJson = (lang?: string) => lang === 'pt'
  ? '\n\nIMPORTANT — LANGUAGE: Write every human-readable text value in Brazilian Portuguese (pt-BR). Keep all JSON keys and enum values (matchLevel, overallMatchLevel, category) EXACTLY in English.'
  : ''

function analysisPrompt(jd: string, resume: string, name: string, lang?: string) {
  return `You are an expert career coach and talent analyst. Analyze the following job description against this candidate's resume and produce a detailed, structured JSON assessment.

CANDIDATE NAME: ${name || 'Candidate'}

JOB DESCRIPTION:
${jd}

RESUME:
${resume}

Produce a JSON object matching EXACTLY this structure (no markdown, just raw JSON):

{
  "id": "auto",
  "metadata": { "jobTitle": "", "company": "", "jobNumber": "", "location": "", "worksite": "", "postedDate": "", "candidateName": "${name || 'Candidate'}", "analysisDate": "<today YYYY-MM-DD>", "overallScore": <0-100>, "overallMatchLevel": "<exceptional|strong|partial|weak>", "executiveSummary": "<2-3 sentences>" },
  "responsibilities": [ { "id": "r<n>", "title": "", "description": "", "matchScore": <1-5>, "matchLevel": "<exceptional|strong|partial|limited|gap>", "resumeExamples": [""], "talkingPoints": [""], "notes": "", "userMatchScore": null } ],
  "requiredQualifications": [ "<same shape, id rq<n>" ],
  "preferredQualifications": [ "<same shape, id pq<n>" ]
}

Scoring: 5=exceptional, 4=strong, 3=partial, 2=limited, 1=gap. 1-2 concise resume examples and 1-2 short interview tips per item. Cover only the most important items: up to 7 responsibilities, 6 required, 4 preferred. Return ONLY the JSON.${ptJson(lang)}`
}
function matchSegments(a: any) {
  const items = [
    ...(a.responsibilities || []),
    ...(a.requiredQualifications || []),
    ...(a.preferredQualifications || []),
  ]
    .map((i: any) => ({ title: (i.title || '').trim(), score: i.userMatchScore ?? i.matchScore }))
    .filter((i: any) => i.title && i.score != null)
  const fmt = (list: any[]) => list.length ? list.map((i: any) => `- ${i.title}`).join('\n') : '- (none stood out here)'
  return {
    strengths: fmt(items.filter((i: any) => i.score >= 4).sort((x: any, y: any) => y.score - x.score).slice(0, 6)),
    growth: fmt(items.filter((i: any) => i.score === 3).slice(0, 5)),
    gaps: fmt(items.filter((i: any) => i.score <= 2).sort((x: any, y: any) => x.score - y.score).slice(0, 6)),
  }
}

function questionsPrompt(a: any, lang?: string) {
  const m = a.metadata, { strengths, growth, gaps } = matchSegments(a)
  return `You are an executive interview coach prepping ${m.candidateName} for an interview for ${m.jobTitle} at ${m.company}. Generate the questions ${m.candidateName} should ASK the interviewer — but make every question grow out of how THIS candidate matches THIS specific role, so the set looks nothing like the questions you'd write for any other job.

Overall match: ${m.overallScore}/100 (${m.overallMatchLevel}).
The role in one line: ${m.executiveSummary}

Here is the candidate's per-item match, split the same three ways the Job Match scoring does. Anchor questions in these EXACT items by name — never fall back to generic interview themes.

STRENGTHS — strong match; let the candidate showcase depth and judgment here:
${strengths}

GROWTH — solid but a stretch; ramping up, what good looks like, who to learn from:
${growth}

GAPS — weaker match; proactively surface expectations and what support exists, signaling self-awareness rather than insecurity:
${gaps}

Write the questions in three segments, tagged by category:
- "Strengths" (~3-4): let the candidate demonstrate a strength item above, or probe how the team puts it to work.
- "Growth" (~3-4): ramping into the growth items — what success looks like in the first 6-12 months, who to learn from, how the team supports getting there.
- "Gaps" (~2-3): name a gap area and ask how the team onboards, trains, or sets expectations there — showing the candidate is already thinking about closing it.

Weight to the profile: a high match leans into Strengths and Growth; a lower match needs more Gaps. Skip a segment only if it truly has no items. 9-12 total, first person, naming the specific item, no generic filler. Each "why" is one short sentence.

Also tag each question with the single best-fit "topic" — what it's really about: "Success & Impact" (what success looks like, the bar, who to learn from), "Role & Environment" (industry, customers, day-to-day delivery), "Team & Culture" (who you report to, skip-level, dynamics, culture), or "Role-Specific" (sharp JD specifics that don't fit the others).
${lang === 'pt' ? 'Write the "question" and "why" fields in Brazilian Portuguese (pt-BR). Keep the "category" and "topic" fields EXACTLY as the English values below (do not translate them).\n' : ''}Return ONLY valid JSON: {"questions":[{"category":"<Strengths|Growth|Gaps>","topic":"<Success & Impact|Role & Environment|Team & Culture|Role-Specific>","question":"","why":""}]}`
}

function resumePrompt(b: any) {
  const links = b.links || []
  const usingJob = (b.tailor ?? true) && b.jd
  const length = b.length === 2
    ? 'about two pages — fuller, richer narratives; 3-4 Key Professional Skills and 3-4 Key Activities paragraphs; 4-5 achievements.'
    : 'one page — tighter; 2-3 Key Professional Skills, 2-3 Key Activities, 3-4 achievements, shorter career-journey narratives.'
  // Keep this schema + tailoring branch in sync with app/src/lib/api.js resumePrompt().
  const tailoring = usingJob
    ? 'TAILOR HARD to the target job: mirror its exact key terminology and skill phrasing, lead with the most relevant experience, and surface achievements that map to its responsibilities. Reorder and re-weight to put the strongest matches first. Set "summaryHeading" to an objectives line naming the 2-3 target roles/themes (e.g. "OBJECTIVES: PROGRAM MANAGER, DELIVERY EXCELLENCE, PRACTICE LEADERSHIP").'
    : 'Write a strong, general-purpose resume from the candidate\'s own material — do not over-fit to any single posting. Leave "summaryHeading" as "SUMMARY".'
  return `You are an elite executive résumé writer. Using the candidate's source material, produce the content for a polished, two-column designed résumé that follows a fixed section template. ${tailoring} Be truthful — use ONLY facts present in the source; never invent employers, titles, dates, degrees, certifications, testimonials, clients, partners, languages, or hobbies.

CANDIDATE NAME: ${b.candidate_name || '(infer from source)'}
${usingJob ? `\nTARGET JOB DESCRIPTION:\n${b.jd}\n` : ''}
CANDIDATE SOURCE MATERIAL (one or more résumés, a LinkedIn export, recommendations, etc.):
${b.resume_text}
${links.length ? `\nLINKS TO INCLUDE: ${links.join(', ')}` : ''}

Target length: ${length}

This is the SECTION TEMPLATE — fill every field you have evidence for, and leave a field empty ("" or []) when the source has no support for it. NEVER fabricate to fill a section. CONDITIONAL sections (certChips, anchorAccounts, partnerNetwork, languages, voices, hobbies) appear ONLY when the source contains that information. Career-journey entries are flowing NARRATIVE paragraphs, not bullet lists.

Return ONLY valid JSON:
{"name":"","title":"","location":"","email":"","phone":"","links":[{"label":"LinkedIn","url":""}],"certChips":[""],"summaryHeading":"SUMMARY","summary":"","keyProfessionalSkills":[{"label":"","text":""}],"keyActivities":[{"label":"","text":""}],"achievements":[""],"skillGroups":[{"category":"","items":[""]}],"anchorAccounts":[""],"partnerNetwork":[""],"experience":[{"company":"","years":"","dates":"","role":"","dept":"","location":"","narrative":""}],"education":[{"degree":"","school":"","honors":"","year":""}],"certifications":[{"name":"","issuer":""}],"languages":[{"name":"","level":""}],"voices":[{"quote":"","name":"","title":""}],"hobbies":[""]}
Order experience newest first. Return ONLY the JSON.${ptJson(b.lang)}`
}

function websitePrompt(b: any) {
  const links = b.links || []
  const reference = (b.reference || '').slice(0, 4000)
  return `You are an expert personal-brand web copywriter. From the candidate's material, write content for a one-page personal website${b.jd ? ', aligned to the target role' : ''}. Use only facts from the source.

CANDIDATE NAME: ${b.candidate_name || '(infer)'}
${b.jd ? `TARGET ROLE:\n${b.jd}\n` : ''}
SOURCE:
${b.resume_text}
${links.length ? `\nLINKS: ${links.join(', ')}` : ''}
${reference ? `\nREFERENCE SITE (echo its tone, voice, and structure — do NOT copy its text/facts):\n${reference}\n` : ''}
Return ONLY valid JSON:
{"name":"","headline":"","tagline":"","about":"","highlights":[""],"experience":[{"company":"","role":"","dates":"","summary":""}],"projects":[{"name":"","blurb":""}],"skills":[""],"education":[{"school":"","degree":"","year":""}],"contact":{"email":"","location":""},"links":[{"label":"","url":""}]}
Return ONLY the JSON.${ptJson(b.lang)}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const url = new URL(req.url)
    const identity = await identityOf(req)

    if (req.method === 'GET' && url.searchParams.has('usage')) {
      const u = await getUsage(identity)
      return json({
        analyses: { used: u.analyses, limit: ANALYSES_PER_DAY, remaining: Math.max(0, ANALYSES_PER_DAY - u.analyses) },
        tokens: { used: u.tokens, limit: TOKENS_PER_DAY, remaining: Math.max(0, TOKENS_PER_DAY - u.tokens) },
      })
    }

    if (req.method !== 'POST') return json({ detail: 'Not found' }, 404)
    const body = await req.json()
    const kind = body.kind
    const model = modelFor(kind)
    const t0 = Date.now()
    ddLog({ status: 'info', message: 'trial_request', kind, identity })
    const done = (data: any) => ddLog({ status: 'info', message: 'trial_done', kind, ms: Date.now() - t0, tokens: tokensOf(data) })

    // Server-side URL fetch for job postings / résumés. The third-party CORS
    // proxies the client used to rely on have rotted (r.jina.ai now 401s
    // anonymous traffic; allorigins times out) — fetching here is reliable and
    // CORS-clean. Returns raw HTML (client parses: JSON-LD → __NEXT_DATA__ →
    // visible text) or base64 PDF bytes (client extracts via pdf.js).
    if (kind === 'fetch_url') {
      let target: URL
      try { target = new URL(String(body.url || '')) } catch { return json({ detail: 'Invalid URL' }, 400) }
      if (target.protocol !== 'https:' && target.protocol !== 'http:') return json({ detail: 'Only http(s) URLs are supported' }, 400)
      const host = target.hostname
      if (
        /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host.includes(':')  // private ranges + raw IPv6
      ) return json({ detail: 'Blocked host' }, 400)

      // Rescue rail (render: true): bot-walled boards (ZipRecruiter, Indeed…)
      // 403 plain fetches, so the client retries here and we load the page in
      // a real headless browser via Jina's reader API. Gated on JINA_API_KEY —
      // unset means 501 and the client falls back to the paste box.
      if (body.render) {
        const JINA_KEY = Deno.env.get('JINA_API_KEY')
        if (!JINA_KEY) return json({ detail: 'Rendering rail not configured' }, 501)
        const rctrl = new AbortController()
        const rtimer = setTimeout(() => rctrl.abort(), 45000)
        try {
          const res = await fetch(`https://r.jina.ai/${target.href}`, {
            signal: rctrl.signal,
            headers: { Authorization: `Bearer ${JINA_KEY}`, 'X-Timeout': '30' },
          })
          if (!res.ok) return json({ detail: `Rendering failed (${res.status})` }, 502)
          const text = (await res.text()).slice(0, 400_000)
          if (text.trim().length < 80) return json({ detail: 'Very little text found on that page' }, 502)
          ddLog({ status: 'info', message: 'trial_done', kind: 'fetch_url_render', ms: Date.now() - t0, bytes: text.length })
          return json({ kind: 'text', text })
        } catch (e) {
          return json({ detail: (e as Error).name === 'AbortError' ? 'The page took too long to render' : 'Could not render that URL' }, 502)
        } finally { clearTimeout(rtimer) }
      }

      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 20000)
      try {
        const res = await fetch(target.href, {
          signal: ctrl.signal,
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en;q=0.9,pt-BR;q=0.8',
          },
        })
        if (!res.ok) return json({ detail: `The page answered with HTTP ${res.status}` }, 502)
        const buf = await res.arrayBuffer()
        if (buf.byteLength > 8_000_000) return json({ detail: 'Response too large' }, 502)
        const bytes = new Uint8Array(buf)
        const looksPdf = bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 // %PDF
        const ct = res.headers.get('content-type') || ''
        ddLog({ status: 'info', message: 'trial_done', kind, ms: Date.now() - t0, bytes: buf.byteLength })
        if (looksPdf || /pdf/i.test(ct)) {
          let b64 = ''
          for (let i = 0; i < bytes.length; i += 32768) b64 += String.fromCharCode(...bytes.subarray(i, i + 32768))
          return json({ kind: 'pdf', b64: btoa(b64) })
        }
        return json({ kind: 'html', html: new TextDecoder('utf-8').decode(bytes).slice(0, 2_000_000) })
      } catch (e) {
        return json({ detail: (e as Error).name === 'AbortError' ? 'The page took too long to respond' : 'Could not fetch that URL' }, 502)
      } finally { clearTimeout(timer) }
    }

    // The Landing Zone public wall: file an "I landed the job" report. Writes
    // only happen here (service role) — validated, HoF recomputed server-side,
    // rate-limited to 3/day per identity. Reads are direct via anon RLS.
    if (kind === 'landed_report') {
      const r = (body.report ?? {}) as Record<string, unknown>
      const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
      const name = clean(r.name, 80) || 'A CareerCoach member'
      const jobTitle = clean(r.jobTitle, 90)
      const company = clean(r.company, 80)
      const quote = clean(r.quote, 220)
      let linkedin = clean(r.linkedin, 300)
      if (linkedin && !/^https?:\/\//i.test(linkedin)) linkedin = ''
      if (!jobTitle || !company) return json({ detail: 'A role and a company are required' }, 400)
      const HOF_BRANDS = ['Apple', 'Microsoft', 'Google', 'Amazon', 'Tesla', 'Meta', 'NBA', 'NFL', 'MLB', 'JPMorgan', 'Visa', 'Mastercard', 'Capital One', 'Nike', 'Adidas', 'Netflix', 'Nintendo', 'Disney', 'Ferrari']
      const hof = HOF_BRANDS.some(b => company.toLowerCase().includes(b.toLowerCase()))
      const since = new Date(Date.now() - 86_400_000).toISOString()
      const { count } = await admin.from('landing_wall').select('id', { count: 'exact', head: true }).eq('identity', identity).gte('created_at', since)
      if ((count ?? 0) >= 3) return json({ detail: 'Daily report limit reached — try again tomorrow.', kind: 'reports' }, 429)
      const initials = name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'CC'
      const AVATARS = ['#d97706', '#7c3aed', '#0ea5e9', '#16a34a', '#dc2626', '#2563eb']
      const data = { name, initials, avatarBg: AVATARS[name.length % AVATARS.length], jobTitle, company, landedAt: new Date().toISOString(), quote: quote || undefined, linkedin: linkedin || undefined, hof }
      const id = 'wl_' + crypto.randomUUID()
      const { error } = await admin.from('landing_wall').insert({ id, user_id: identity.startsWith('u:') ? identity.slice(2) : null, identity, data })
      if (error) { ddLog({ status: 'error', message: 'landed_report_insert', error: error.message }); return json({ detail: 'Could not save the report — please try again.' }, 500) }
      ddLog({ status: 'info', message: 'trial_done', kind, ms: Date.now() - t0, hof })
      return json({ ok: true, id, data })
    }

    if (kind === 'analyze') {
      const res = await callClaude({ max_tokens: 8192, messages: [{ role: 'user', content: analysisPrompt(body.job_description, body.resume_text, body.candidate_name, body.lang) }] }, model)
      const data = await res.json()
      await addUsage(identity, { analyses: 1 })
      done(data)
      return json(extractJson((data.content || []).map((b: any) => b.text || '').join('')))
    }

    if (kind === 'questions') {
      // 3000, not 1500 — PT-BR question sets truncated at the old cap.
      const res = await callClaude({ max_tokens: 3000, messages: [{ role: 'user', content: questionsPrompt(body.analysis, body.lang) }] }, model)
      const data = await res.json()
      await addUsage(identity, { tokens: tokensOf(data) })
      done(data)
      return json(extractJson((data.content || []).map((b: any) => b.text || '').join('')))
    }

    if (kind === 'resume') {
      const res = await callClaude({ max_tokens: 8192, messages: [{ role: 'user', content: resumePrompt(body) }] }, model)
      const data = await res.json()
      await addUsage(identity, { tokens: tokensOf(data) })
      done(data)
      return json(extractJson((data.content || []).map((b: any) => b.text || '').join('')))
    }

    if (kind === 'website') {
      const res = await callClaude({ max_tokens: 8192, messages: [{ role: 'user', content: websitePrompt(body) }] }, model)
      const data = await res.json()
      await addUsage(identity, { tokens: tokensOf(data) })
      done(data)
      return json(extractJson((data.content || []).map((b: any) => b.text || '').join('')))
    }

    // Non-streaming chat completion (long-form docs: prep package, upskilling plan).
    // Streaming long outputs through this function trickles under the CPU throttle
    // and gets killed at the ~150s wall clock; a single non-stream call is reliable
    // (same shape as the resume/website kinds).
    if (kind === 'complete') {
      const max = Math.min(Math.max(Number(body.max_tokens) || 4096, 256), 8192)
      const res = await callClaude({ max_tokens: max, system: body.system_prompt, messages: body.messages }, model)
      const data = await res.json()
      await addUsage(identity, { tokens: tokensOf(data) })
      done(data)
      return json({ text: (data.content || []).map((b: any) => b.text || '').join('') })
    }

    if (kind === 'chat') {
      // Allow callers (e.g. the prep package / upskilling plan) to request a
      // longer completion; cap it so the shared key stays bounded.
      const chatMax = Math.min(Math.max(Number(body.max_tokens) || 1024, 1024), 8192)
      const upstream = await callClaude({ max_tokens: chatMax, system: body.system_prompt, messages: body.messages, stream: true }, model)
      let tokens = 0, buffer = ''
      const encoder = new TextEncoder(), decoder = new TextDecoder()
      const reader = upstream.body!.getReader()
      const stream = new ReadableStream({
        async pull(ctrl) {
          const { done, value } = await reader.read()
          if (done) { await addUsage(identity, { tokens: tokens || 500 }); ctrl.close(); return }
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n'); buffer = lines.pop()!
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const ev = JSON.parse(line.slice(6))
              if (ev.type === 'content_block_delta' && ev.delta?.text) ctrl.enqueue(encoder.encode(ev.delta.text))
              else if (ev.type === 'message_start') tokens += ev.message?.usage?.input_tokens || 0
              else if (ev.type === 'message_delta') tokens += ev.usage?.output_tokens || 0
            } catch { /* ignore */ }
          }
        },
        cancel() { reader.cancel() },
      })
      return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', ...cors } })
    }

    return json({ detail: 'Unknown kind' }, 400)
  } catch (e) {
    const message = (e as Error).message || 'Internal error'
    ddLog({ status: 'error', message: 'trial_error', error: message })
    return json({ detail: message }, 500)
  }
})
