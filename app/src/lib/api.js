// ── Career Coach API client ───────────────────────────────────────────────────
// Single place that routes every Claude call to the right backend:
//   local  → FastAPI dev server (/api/*)  — Claude Code OAuth
//   direct → api.anthropic.com            — user's own key (unlimited)
//   proxy  → Cloudflare Worker            — Fernando's key, server-enforced free tier
//
// Views call these functions and never touch fetch/branching directly.

import { IS_LOCAL, PROXY_URL, MODEL, getUserKey } from '../config.js'
import { getLang } from '../i18n.jsx'

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'

// Raised on HTTP 429 from the proxy so the UI can prompt "add your own key".
export class QuotaError extends Error {
  constructor(message, kind) {
    super(message)
    this.name = 'QuotaError'
    this.kind = kind // 'analyses' | 'tokens'
  }
}

function anthropicHeaders(key) {
  return {
    'Content-Type': 'application/json',
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  }
}

function extractJson(text) {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('No structured data in the response — please try again.')
  return JSON.parse(m[0])
}

async function readJsonError(res, fallback) {
  const err = await res.json().catch(() => ({}))
  if (res.status === 429) {
    throw new QuotaError(err.detail || err.error || 'Daily free limit reached.', err.kind || 'analyses')
  }
  return new Error(err.detail || err.error?.message || err.error || fallback || `Request failed (${res.status})`)
}

// ── Prompts ───────────────────────────────────────────────────────────────────

export function analysisPrompt(jd, resume, candidateName) {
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

export function questionsPrompt(analysis) {
  const { metadata, responsibilities } = analysis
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
${getLang() === 'pt' ? 'Write the "question" and "why" fields in Brazilian Portuguese (pt-BR). Keep the "category" field EXACTLY as one of the English values listed below (do not translate it).\n' : ''}
Return ONLY valid JSON: {"questions":[{"category":"<Success & Impact|Role & Environment|Team & Culture|Role-Specific>","question":"<first person>","why":"<one short sentence>"}]}
Return ONLY the JSON.`
}

// Mock-interview system prompt — fully derived from the analysis (no hardcoded
// candidate/company), so it works for any user the tool is distributed to.
export function interviewSystemPrompt(analysis) {
  const { metadata, responsibilities, requiredQualifications, preferredQualifications } = analysis
  const respList = responsibilities.map(r => `- ${r.title}: ${r.description}`).join('\n')
  const qualList = [...requiredQualifications, ...preferredQualifications].map(q => `- ${q.title}`).join('\n')
  const evidence = [...responsibilities, ...requiredQualifications, ...preferredQualifications]
    .filter(i => (i.userMatchScore ?? i.matchScore) >= 4)
    .flatMap(i => i.resumeExamples || [])
    .slice(0, 8)
  const background = evidence.length
    ? evidence.map(s => `- ${s}`).join('\n')
    : '- (Limited resume detail — draw the candidate out through your questions.)'

  return `You are an experienced hiring manager and interview coach helping ${metadata.candidateName} prepare for a mock interview for the role of ${metadata.jobTitle} at ${metadata.company}.

ROLE CONTEXT:
${metadata.executiveSummary}

KEY RESPONSIBILITIES:
${respList}

QUALIFICATIONS SOUGHT:
${qualList}

CANDIDATE BACKGROUND (from their resume analysis):
${background}

COACHING GUIDELINES:
1. Conduct the interview in a realistic but supportive tone — you want the candidate to succeed.
2. Ask one focused question at a time.
3. After the candidate answers, give specific constructive feedback: what landed well; where to be more concrete (metrics, project names, outcomes); and stronger framings for a hiring panel.
4. Suggest STAR format (Situation, Task, Action, Result) when appropriate.
5. Highlight where the candidate's background is a unique differentiator worth emphasizing.
6. After 2-3 questions on a topic, offer to shift to a new area or continue.
7. Respond in plain text — no markdown headers, but bullet points are fine.
8. Keep responses focused and conversational, not lecture-style.
${getLang() === 'pt' ? '9. Respond entirely in Brazilian Portuguese (pt-BR).' : ''}

Start by responding to whatever the candidate says to kick off the session.`
}

// ── Analyze ─────────────────────────────────────────────────────────────────--

export async function analyze({ jd, resume, candidateName }) {
  let parsed

  if (IS_LOCAL) {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_description: jd, resume_text: resume, candidate_name: candidateName || 'Candidate' }),
    })
    if (!res.ok) throw await readJsonError(res, 'Backend error')
    parsed = await res.json()
  } else {
    const key = getUserKey()
    if (key) {
      const res = await fetch(ANTHROPIC_URL, {
        method: 'POST',
        headers: anthropicHeaders(key),
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 8192,
          messages: [{ role: 'user', content: analysisPrompt(jd, resume, candidateName) }],
        }),
      })
      if (!res.ok) throw await readJsonError(res, 'API request failed')
      const data = await res.json()
      parsed = extractJson(data.content?.[0]?.text || '')
    } else if (PROXY_URL) {
      const res = await fetch(`${PROXY_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_description: jd, resume_text: resume, candidate_name: candidateName || 'Candidate' }),
      })
      if (!res.ok) throw await readJsonError(res, 'Proxy error')
      parsed = await res.json()
    } else {
      throw new Error('Enter your Anthropic API key to run the analysis.')
    }
  }

  parsed.id = `analysis_${Date.now()}`
  return parsed
}

// ── Interviewer questions ──────────────────────────────────────────────────--

export async function interviewQuestions(analysis) {
  let result

  if (IS_LOCAL) {
    const res = await fetch('/api/interview-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysis }),
    })
    if (!res.ok) throw await readJsonError(res, 'Backend error')
    result = await res.json()
  } else {
    const key = getUserKey()
    if (key) {
      const res = await fetch(ANTHROPIC_URL, {
        method: 'POST',
        headers: anthropicHeaders(key),
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 1500,
          messages: [{ role: 'user', content: questionsPrompt(analysis) }],
        }),
      })
      if (!res.ok) throw await readJsonError(res, 'API error')
      const data = await res.json()
      result = extractJson((data.content || []).map(b => b.text || '').join(''))
    } else if (PROXY_URL) {
      const res = await fetch(`${PROXY_URL}/interview-questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis }),
      })
      if (!res.ok) throw await readJsonError(res, 'Proxy error')
      result = await res.json()
    } else {
      throw new Error('Add your Anthropic API key to generate questions.')
    }
  }

  const list = result.questions || []
  if (!list.length) throw new Error('No questions returned.')
  return list
}

// ── Chat (streaming) ──────────────────────────────────────────────────────────
// onChunk(accumulatedText) is called as text arrives. Returns the final text.

export async function chat({ messages, systemPrompt, onChunk }) {
  const apiMessages = messages.map(m => ({ role: m.role, content: m.content }))
  let accumulated = ''
  const push = txt => { accumulated = txt; onChunk?.(accumulated) }

  if (IS_LOCAL || (!getUserKey() && PROXY_URL)) {
    // Plain-text streaming endpoints (FastAPI dev or Worker proxy)
    const url = IS_LOCAL ? '/api/chat' : `${PROXY_URL}/chat`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: apiMessages, system_prompt: systemPrompt }),
    })
    if (!res.ok) throw await readJsonError(res, 'Backend error')
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      push(accumulated + decoder.decode(value, { stream: true }))
    }
    return accumulated
  }

  // Direct Anthropic with the user's key (SSE)
  const key = getUserKey()
  if (!key) throw new Error('Enter your Anthropic API key to use Interview Prep.')
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: anthropicHeaders(key),
    body: JSON.stringify({ model: MODEL, max_tokens: 1024, system: systemPrompt, messages: apiMessages, stream: true }),
  })
  if (!res.ok) throw await readJsonError(res, 'API error')
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const chunk = decoder.decode(value, { stream: true })
    for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
      const data = line.slice(6)
      if (data === '[DONE]') continue
      try {
        const parsed = JSON.parse(data)
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          push(accumulated + parsed.delta.text)
        }
      } catch {}
    }
  }
  return accumulated
}

// ── Usage (free-tier quota) ────────────────────────────────────────────────--
// Returns null when unlimited (local or BYO key). Otherwise { analyses, tokens }.

export async function getUsage() {
  if (IS_LOCAL || getUserKey() || !PROXY_URL) return null
  try {
    const res = await fetch(`${PROXY_URL}/usage`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}
