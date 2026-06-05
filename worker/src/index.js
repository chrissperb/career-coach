// Career Coach proxy — Cloudflare Worker
//
// Holds Fernando's Anthropic key as a secret and enforces a free tier that
// can't be bypassed by clearing browser storage (limits are keyed by a hash of
// the caller's IP, server-side, per UTC day):
//   • 3 analyses/day            (FREE_ANALYSES_PER_DAY)
//   • a daily token budget for Interview Prep (FREE_TOKENS_PER_DAY)
// Users who add their own key in the app bypass the Worker entirely.

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-4-6'

// ── Prompts (kept in sync with app/src/lib/api.js) ────────────────────────────

function analysisPrompt(jd, resume, candidateName) {
  const name = candidateName || 'Candidate'
  return `You are an expert career coach and talent analyst. Analyze the following job description against this candidate's resume and produce a detailed, structured JSON assessment.

CANDIDATE NAME: ${name}

JOB DESCRIPTION:
${jd}

RESUME:
${resume}

Produce a JSON object matching EXACTLY this structure (no markdown, just raw JSON):

{
  "id": "auto",
  "metadata": {
    "jobTitle": "<exact job title from JD>",
    "company": "<company name>",
    "jobNumber": "",
    "location": "<location from JD>",
    "worksite": "<worksite info>",
    "postedDate": "",
    "candidateName": "${name}",
    "analysisDate": "<today's date YYYY-MM-DD>",
    "overallScore": <integer 0-100>,
    "overallMatchLevel": "<exceptional|strong|partial|weak>",
    "executiveSummary": "<2-3 sentence objective summary of the match>"
  },
  "responsibilities": [
    {
      "id": "r<n>",
      "title": "<short title>",
      "description": "<full text from JD>",
      "matchScore": <1-5>,
      "matchLevel": "<exceptional|strong|partial|limited|gap>",
      "resumeExamples": ["<specific example from resume>"],
      "talkingPoints": ["<interview coaching tip>"],
      "notes": "",
      "userMatchScore": null
    }
  ],
  "requiredQualifications": [ <same structure, id: "rq<n>"> ],
  "preferredQualifications": [ <same structure, id: "pq<n>"> ]
}

Scoring: 5=exceptional, 4=strong, 3=partial, 2=limited, 1=gap.
Include 2-3 specific resume examples and 2-3 interview tips per item.
Return ONLY the JSON.`
}

function questionsPrompt(analysis) {
  const { metadata, responsibilities = [] } = analysis
  const respList = responsibilities.slice(0, 12).map(r => `- ${r.title}`).join('\n')
  return `You are an executive interview coach. ${metadata.candidateName} is interviewing for the role of ${metadata.jobTitle} at ${metadata.company}. At the end of interviews the candidate gets to ask their own questions. Generate thoughtful, specific questions the candidate should ask the interviewer — tailored to THIS role and THIS candidate's fit.

ROLE CONTEXT:
${metadata.executiveSummary}
Overall candidate-role match: ${metadata.overallScore}/100 (${metadata.overallMatchLevel}).

KEY RESPONSIBILITIES:
${respList}

Always include at least one strong question for EACH of these themes:
1. "Success & Impact" — what success and impact look like in this role (first 6-12 months), and whether there is a high performer on the team they could shadow, mimic, or learn from.
2. "Role & Environment" — the type of industry, customers, and delivery environment they would work in day to day.
3. "Team & Culture" — what it is like to work in the group, who they would report to and the skip-level leader, team dynamics, and the culture outside of work.

Then add 2-4 sharp "Role-Specific" questions unique to this JD that show the candidate has done their homework. Where the match is exceptional, include a question probing growth or stretch; where there are gaps, surface expectations in that area.

Phrase every question in the first person, the natural way a thoughtful senior candidate would say it out loud. 8-11 questions total.

Return ONLY valid JSON: {"questions":[{"category":"<Success & Impact|Role & Environment|Team & Culture|Role-Specific>","question":"<first person>","why":"<one short sentence>"}]}
Return ONLY the JSON.`
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  }
}

function json(body, env, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
  })
}

function today() {
  return new Date().toISOString().slice(0, 10) // YYYY-MM-DD (UTC)
}

async function identity(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  const data = new TextEncoder().encode(`${env.APP_SALT || 'career-coach'}:${ip}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24)
}

async function getCount(env, key) {
  const v = await env.USAGE.get(key)
  return v ? parseInt(v, 10) || 0 : 0
}

async function addCount(env, key, delta) {
  const next = (await getCount(env, key)) + delta
  // Expire ~2 days out so yesterday's buckets self-clean.
  await env.USAGE.put(key, String(next), { expirationTtl: 60 * 60 * 48 })
  return next
}

function extractJson(text) {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('No JSON in model response')
  return JSON.parse(m[0])
}

async function callAnthropic(env, { messages, system, max_tokens }) {
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens, ...(system ? { system } : {}), messages }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Anthropic error ${res.status}`)
  }
  return res.json()
}

// ── Endpoints ─────────────────────────────────────────────────────────────────

async function handleAnalyze(request, env) {
  const id = await identity(request, env)
  const limit = parseInt(env.FREE_ANALYSES_PER_DAY || '3', 10)
  const key = `analyze:${id}:${today()}`
  const used = await getCount(env, key)
  if (used >= limit) {
    return json({ detail: `You've used your ${limit} free analyses for today.`, kind: 'analyses' }, env, 429)
  }

  const { job_description, resume_text, candidate_name } = await request.json()
  if (!job_description || !resume_text) return json({ detail: 'job_description and resume_text are required' }, env, 400)

  const data = await callAnthropic(env, {
    messages: [{ role: 'user', content: analysisPrompt(job_description, resume_text, candidate_name) }],
    max_tokens: 8192,
  })
  const result = extractJson((data.content || []).map(b => b.text || '').join(''))
  await addCount(env, key, 1)
  return json(result, env)
}

async function handleInterviewQuestions(request, env) {
  const id = await identity(request, env)
  const limit = parseInt(env.FREE_TOKENS_PER_DAY || '30000', 10)
  const tkey = `tokens:${id}:${today()}`
  if (await getCount(env, tkey) >= limit) {
    return json({ detail: 'Daily free interview-prep limit reached.', kind: 'tokens' }, env, 429)
  }

  const { analysis } = await request.json()
  if (!analysis?.metadata) return json({ detail: 'analysis is required' }, env, 400)

  const data = await callAnthropic(env, {
    messages: [{ role: 'user', content: questionsPrompt(analysis) }],
    max_tokens: 1500,
  })
  const usage = (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
  await addCount(env, tkey, usage)
  return json(extractJson((data.content || []).map(b => b.text || '').join('')), env)
}

async function handleChat(request, env, ctx) {
  const id = await identity(request, env)
  const limit = parseInt(env.FREE_TOKENS_PER_DAY || '30000', 10)
  const tkey = `tokens:${id}:${today()}`
  if (await getCount(env, tkey) >= limit) {
    return json({ detail: 'Daily free interview-prep limit reached.', kind: 'tokens' }, env, 429)
  }

  const { messages, system_prompt } = await request.json()
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 1024, system: system_prompt, messages, stream: true }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    return json({ detail: err.error?.message || `Anthropic error ${res.status}` }, env, 502)
  }

  // Re-emit Anthropic SSE as plain text deltas (the frontend proxy path reads
  // raw text), while tallying token usage to KV when the stream finishes.
  let tokens = 0
  let buffer = ''
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const reader = res.body.getReader()

  const stream = new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        ctx.waitUntil(addCount(env, tkey, tokens || 500))
        controller.close()
        return
      }
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6)
        if (payload === '[DONE]') continue
        try {
          const ev = JSON.parse(payload)
          if (ev.type === 'content_block_delta' && ev.delta?.text) controller.enqueue(encoder.encode(ev.delta.text))
          else if (ev.type === 'message_start') tokens += ev.message?.usage?.input_tokens || 0
          else if (ev.type === 'message_delta') tokens += ev.usage?.output_tokens || 0
        } catch {}
      }
    },
    cancel() { reader.cancel() },
  })

  return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...corsHeaders(env) } })
}

async function handleUsage(request, env) {
  const id = await identity(request, env)
  const aLimit = parseInt(env.FREE_ANALYSES_PER_DAY || '3', 10)
  const tLimit = parseInt(env.FREE_TOKENS_PER_DAY || '30000', 10)
  const aUsed = await getCount(env, `analyze:${id}:${today()}`)
  const tUsed = await getCount(env, `tokens:${id}:${today()}`)
  return json({
    analyses: { used: aUsed, limit: aLimit, remaining: Math.max(0, aLimit - aUsed) },
    tokens: { used: tUsed, limit: tLimit, remaining: Math.max(0, tLimit - tUsed) },
  }, env)
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(env) })
    const url = new URL(request.url)
    try {
      if (request.method === 'GET' && url.pathname === '/usage') return await handleUsage(request, env)
      if (request.method === 'GET' && url.pathname === '/health') return json({ status: 'ok' }, env)
      if (request.method === 'POST' && url.pathname === '/analyze') return await handleAnalyze(request, env)
      if (request.method === 'POST' && url.pathname === '/interview-questions') return await handleInterviewQuestions(request, env)
      if (request.method === 'POST' && url.pathname === '/chat') return await handleChat(request, env, ctx)
      return json({ detail: 'Not found' }, env, 404)
    } catch (err) {
      return json({ detail: err.message || 'Internal error' }, env, 500)
    }
  },
}
