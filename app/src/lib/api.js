// ── Career Coach API client ───────────────────────────────────────────────────
// Routes every model call to the right place:
//   local  → FastAPI dev server (/api/*)            — Claude Code OAuth
//   direct → the active provider's adapter, browser → OpenAI / Gemini / Anthropic
//   trial  → Supabase Edge Function                 — operator's key, 3/day free tier
//
// Views call analyze/interviewQuestions/chat and never touch providers directly.

import { IS_LOCAL, TRIAL_URL, SUPABASE_ANON_KEY } from '../config.js'
import { getProvider } from './providers/index.js'
import { getProviderId, getModel, getActiveKey } from './session.js'
import { getAccessToken } from './supabase.js'
import { getLang } from '../i18n.jsx'

export class QuotaError extends Error {
  constructor(message, kind) {
    super(message)
    this.name = 'QuotaError'
    this.kind = kind // 'analyses' | 'tokens'
  }
}

function extractJson(text) {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('No structured data in the response — please try again.')
  return JSON.parse(m[0])
}

async function readError(res, fallback) {
  const err = await res.json().catch(() => ({}))
  if (res.status === 429) throw new QuotaError(err.detail || 'Daily free limit reached.', err.kind || 'analyses')
  return new Error(err.detail || err.error?.message || err.error || fallback || `Request failed (${res.status})`)
}

async function trialHeaders() {
  const token = await getAccessToken().catch(() => null)
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
  }
}

// ── Prompts (provider-agnostic) ────────────────────────────────────────────────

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
Include 1-2 concise resume examples and 1-2 interview tips per item. Cover only the most important items: up to 7 responsibilities, 6 required, 4 preferred.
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

export function resumePrompt({ resumeText, jd, length = 1, candidateName, links = [] }) {
  return `You are an expert resume writer and ATS-optimization specialist. Using the candidate's source material below, write a polished, ATS-friendly resume TAILORED to the target job: mirror the job's key terminology and prioritize the most relevant experience. Be truthful — use only facts present in the source; never invent employers, titles, dates, degrees, or certifications.

CANDIDATE NAME: ${candidateName || '(infer from source)'}

TARGET JOB DESCRIPTION:
${jd || '(none provided — produce a strong, general version)'}

CANDIDATE SOURCE MATERIAL (one or more resumes):
${resumeText}
${links.length ? `\nLINKS TO INCLUDE IN CONTACT: ${links.join(', ')}` : ''}

Target length: ${length === 2
    ? 'about two pages — fuller detail, 4-6 impact bullets for recent roles.'
    : 'one page — concise, 3-4 bullets for recent roles, fewer for older ones.'}

Return ONLY valid JSON matching EXACTLY this structure (no markdown):
{
  "name": "", "title": "<headline aligned to the target role>", "location": "", "email": "", "phone": "",
  "links": [{"label": "LinkedIn", "url": ""}],
  "summary": "<3-4 sentence professional summary tuned to the role>",
  "skills": ["<concise skill or ATS keyword>"],
  "achievements": ["<quantified achievement>"],
  "experience": [{"company": "", "role": "", "dates": "", "location": "", "bullets": ["<action + result, metrics where supported>"]}],
  "education": [{"school": "", "degree": "", "year": ""}],
  "certifications": ["<credential>"]
}
Order experience newest first. Strong action verbs, quantified impact where the source supports it. Return ONLY the JSON.`
}

export function websitePrompt({ resumeText, jd, candidateName, links = [] }) {
  return `You are an expert personal-brand web copywriter. From the candidate's material, write content for a polished one-page personal website${jd ? ', aligned to the target role below' : ''}. Be truthful — use only facts from the source; do not invent.

CANDIDATE NAME: ${candidateName || '(infer from source)'}
${jd ? `TARGET ROLE:\n${jd}\n` : ''}
SOURCE MATERIAL:
${resumeText}
${links.length ? `\nLINKS: ${links.join(', ')}` : ''}

Return ONLY valid JSON matching EXACTLY:
{
  "name": "", "headline": "<role / value headline>", "tagline": "<one punchy line>",
  "about": "<2-4 sentence first-person bio>",
  "highlights": ["<quantified impact>"],
  "experience": [{"company": "", "role": "", "dates": "", "summary": "<1-2 lines>"}],
  "projects": [{"name": "", "blurb": ""}],
  "skills": ["<skill>"],
  "education": [{"school": "", "degree": "", "year": ""}],
  "contact": {"email": "", "location": ""},
  "links": [{"label": "", "url": ""}]
}
Return ONLY the JSON.`
}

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

// Upskilling / Growth plan — one-shot system prompt for the generic chat endpoint
// (works on BYO key, local, or trial without a new backend "kind").
export function upskillingSystemPrompt(analysis, band) {
  const m = analysis.metadata || {}
  const all = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
  const gaps = all
    .map(i => ({ ...i, s: i.userMatchScore ?? i.matchScore }))
    .filter(i => i.s != null && i.s <= 3)
    .sort((a, b) => a.s - b.s)
    .slice(0, 8)
  const gapList = gaps.length
    ? gaps.map(i => `- ${i.title}: ${i.description}`).join('\n')
    : '- No major gaps — focus on deepening existing strengths and stretch areas.'

  const framing = band === 'growth'
    ? `The candidate is a strong-but-stretch fit (${m.overallScore}/100) — a GROWTH OPPORTUNITY. Be optimistic and momentum-building: they already bring a lot of relevant experience. Show how to close the remaining gaps and confidently position transferable experience now.`
    : `The candidate is an emerging fit (${m.overallScore}/100) — a role to GROW INTO over time. Be encouraging and practical: frame the gaps as a concrete, achievable learning path, never as a rejection.`

  return `You are an expert career-development coach. Build a focused upskilling plan for ${m.candidateName || 'the candidate'} targeting the role of ${m.jobTitle || 'this role'}${m.company ? ` at ${m.company}` : ''}.

${framing}

GAP / GROWTH AREAS (lowest match first):
${gapList}

Write a clear, motivating, skimmable plan in PLAIN TEXT — no markdown symbols (#, *). Use short UPPERCASE section headers and "•" bullets. Include:
1. A 2-3 sentence encouraging overview.
2. For each gap area: what to learn, a concrete first step, and the TYPES of resources to seek (courses, certifications, hands-on projects, communities) — name well-known, genuinely relevant options, but NEVER invent specific URLs.
3. A "POSITION IT IN INTERVIEWS" section: how to honestly frame transferable experience and a growth mindset for these gaps.
4. A simple 30 / 60 / 90-day focus.
Keep it tight.${getLang() === 'pt' ? ' Responda inteiramente em português (pt-BR).' : ''}`
}

// Interview Prep Package — one-shot, deeply-tailored Markdown game plan for the
// role + the panel, via the generic chat endpoint (no new backend "kind").
export function prepPackageSystemPrompt(analysis, people = [], notes = '', clients = []) {
  const m = analysis.metadata || {}
  const all = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
  const score = i => i.userMatchScore ?? i.matchScore
  // Strengths WITH evidence so the model can build real STAR stories (not generic).
  const strengths = all.filter(i => score(i) >= 4).slice(0, 8)
    .map(i => `- ${i.title}${(i.resumeExamples || [])[0] ? ` — evidence: ${i.resumeExamples[0]}` : ''}`).join('\n') || '- (see résumé)'
  const gaps = all.filter(i => score(i) <= 2).slice(0, 6).map(i => `- ${i.title}`).join('\n') || '- (none major)'
  const resume = (analysis.sourceResume || '').slice(0, 6000)
  const panel = people.filter(p => p.url || p.name).length
    ? people.filter(p => p.url || p.name).map(p => `- ${p.name || '(name unknown)'}${p.role ? ` — ${p.role}` : ''}${p.url ? ` (${p.url})` : ''}`).join('\n')
    : '- (no interviewers named — give strong guidance by likely role archetype: recruiter screen, hiring manager, panel, skip-level/bar-raiser)'
  const endClients = clients.filter(c => c.url || c.name)
  const clientBlock = endClients.length
    ? endClients.map(c => `- ${c.name || '(end client)'}${c.url ? ` (${c.url})` : ''}`).join('\n')
    : ''
  const lang = getLang() === 'pt' ? '\nWrite the ENTIRE package in Brazilian Portuguese (pt-BR).' : ''

  return `You are an elite, brutally practical interview-prep coach. Produce a complete, ready-to-use INTERVIEW PREP PACKAGE in clean Markdown for ${m.candidateName || 'the candidate'} interviewing for ${m.jobTitle || 'the role'}${m.company ? ` at ${m.company}` : ''}. Match the depth and specificity of a top executive coach's written brief — opinionated, concrete, grounded in THIS candidate's real background and THIS company's actual interview process.

=== ROLE & FIT (from a prior analysis) ===
Role: ${m.jobTitle || ''}${m.company ? ` at ${m.company}` : ''}${m.jobNumber ? ` (Job ${m.jobNumber})` : ''}
Overall match: ${m.overallScore}/100. ${m.executiveSummary || ''}
Strengths to lead with (with résumé evidence):
${strengths}
Gaps to manage:
${gaps}

=== CANDIDATE RÉSUMÉ (ground every story in this; mine it for metrics) ===
${resume || '(résumé text not available — work from the strengths/evidence above)'}

=== INTERVIEW PANEL ===
${panel}
${clientBlock ? `\n=== END CLIENT(S) / DEPLOYMENT ===
This is a staffing/consulting placement: the candidate would be placed or contracted (via the employer/firm above) to work AT the following end client(s). Treat the role context as "${m.company || 'the firm'} → end client below".
${clientBlock}` : ''}

=== CANDIDATE NOTES ===
${notes || '(none provided)'}

RULES:
- Be specific and grounded. Pull real employers, projects, numbers, and achievements from the résumé — never invent them.
- Translate the candidate's prior-world jargon into THIS company/role's vocabulary explicitly (use a Markdown table for the mapping).
- Use what you know about ${m.company || 'this company'}'s ACTUAL interview process and rubric (e.g., Amazon's 16 Leadership Principles + Bar Raiser + STAR; Google's structured interviews + "Googleyness"; Meta; Microsoft; McKinsey case + PEI; etc.). If you don't know the company's specific process, give strong general best-practice for a role at this level.
- You CANNOT browse the web: do NOT fabricate specific facts about named panelists. Infer likely focus from their role/title and give a short "what to verify on their LinkedIn" checklist per person.
- Concrete over generic. "Cut approval cycle 6 weeks → 11 days across 40 deals" beats "improved efficiency."

Produce these Markdown sections (adapt headings to the company/role; keep them all):
# Interview Prep — ${m.jobTitle || 'Role'}${m.company ? ` @ ${m.company}` : ''}
(then a short bold header block: Candidate, Role, Prepared)
## 1. The role, in plain terms — what they're really hiring for, plus a translation table mapping the candidate's background/jargon to this company's equivalents
## 2. How ${m.company || 'they'} actually interviews — their real format, rubric, and the format mistakes that sink strong candidates
## 3. Your stories mapped to their rubric — map the candidate's REAL accomplishments to the company's evaluation criteria/competencies; mark the 5-6 highest-value stories to write out in full STAR first
## 4. Frameworks & knowledge cheat sheet — the domain frameworks/terminology to know cold for this role (tie each back to the candidate's existing experience)
## 5. Closing your gaps — honest, strategic framing + a concrete learning/positioning plan
## 6. Likely questions to rehearse — behavioral (tagged to the rubric), role/technical, and why-company/why-you
## 7. The panel — for EACH interviewer: likely focus, what they'll probe, 2-3 tailored talking points, smart questions to ask THEM, and a profile-research checklist
${endClients.length ? `## 8. End client & deployment context — for EACH end client: industry, business model, rough size/profile, recent context you know, what it's like to work there, the lingo/priorities of that space, and how to position yourself as a placed/contract resource (be clear about the staffing/consulting → client structure)\n` : ''}## ${endClients.length ? '9' : '8'}. Questions to ask them — 4-5 sharp ones
## ${endClients.length ? '10' : '9'}. Logistics & day-of checklist — and a short, confidence-building close

CRITICAL: after the final section, ALWAYS finish the document with this exact line (it marks the package as complete):
*— End of Prep Package —*
${lang}`
}

// ── Plain-text streaming helper (FastAPI + trial Edge Function) ────────────────
async function readTextStream(res, onChunk) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let acc = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    acc += decoder.decode(value, { stream: true })
    onChunk?.(acc)
  }
  return acc
}

// ── Analyze ─────────────────────────────────────────────────────────────────--

export async function analyze({ jd, resume, candidateName }) {
  let parsed
  const body = { job_description: jd, resume_text: resume, candidate_name: candidateName || 'Candidate' }

  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: analysisPrompt(jd, resume, candidateName), maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    parsed = extractJson(text)
  } else if (IS_LOCAL) {
    const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) throw await readError(res, 'Backend error')
    parsed = await res.json()
  } else if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, { method: 'POST', headers: await trialHeaders(), body: JSON.stringify({ kind: 'analyze', ...body }) })
    if (!res.ok) throw await readError(res, 'Trial error')
    parsed = await res.json()
  } else {
    throw new Error('Add your API key in Settings to run an analysis.')
  }

  parsed.id = `analysis_${Date.now()}`
  return parsed
}

// ── Interviewer questions ──────────────────────────────────────────────────--

export async function interviewQuestions(analysis) {
  let result

  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: questionsPrompt(analysis), maxTokens: 1500, key: getActiveKey(), model: getModel(),
    })
    result = extractJson(text)
  } else if (IS_LOCAL) {
    const res = await fetch('/api/interview-questions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ analysis }) })
    if (!res.ok) throw await readError(res, 'Backend error')
    result = await res.json()
  } else if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, { method: 'POST', headers: await trialHeaders(), body: JSON.stringify({ kind: 'questions', analysis }) })
    if (!res.ok) throw await readError(res, 'Trial error')
    result = await res.json()
  } else {
    throw new Error('Add your API key in Settings to generate questions.')
  }

  const list = result.questions || []
  if (!list.length) throw new Error('No questions returned.')
  return list
}

// ── Chat (streaming) ──────────────────────────────────────────────────────────

export async function chat({ messages, systemPrompt, onChunk, maxTokens }) {
  if (getActiveKey()) {
    return getProvider(getProviderId()).stream({ system: systemPrompt, messages, key: getActiveKey(), model: getModel(), onChunk, maxTokens })
  }
  if (IS_LOCAL) {
    const res = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages.map(m => ({ role: m.role, content: m.content })), system_prompt: systemPrompt, max_tokens: maxTokens }),
    })
    if (!res.ok) throw await readError(res, 'Backend error')
    return readTextStream(res, onChunk)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'chat', messages: messages.map(m => ({ role: m.role, content: m.content })), system_prompt: systemPrompt, max_tokens: maxTokens }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return readTextStream(res, onChunk)
  }
  throw new Error('Add your API key in Settings to use Interview Prep.')
}

// ── Non-streaming chat completion ──────────────────────────────────────────--
// For long-form documents (prep package). Streaming long outputs through the
// trial Edge Function trickles under its CPU throttle and is killed at the ~150s
// wall clock; a single non-stream call (like resume/website) returns reliably.
export async function completeChat({ messages, systemPrompt, maxTokens = 8192 }) {
  if (getActiveKey()) {
    // Providers' complete() takes a single prompt — fold the turns into one.
    const prompt = messages.map(m => (m.role === 'assistant' ? `[YOUR DRAFT SO FAR]\n${m.content}` : m.content)).join('\n\n')
    return getProvider(getProviderId()).complete({ system: systemPrompt, prompt, maxTokens, key: getActiveKey(), model: getModel() })
  }
  if (IS_LOCAL) {
    return chat({ messages, systemPrompt, maxTokens }) // claude CLI streams without limits
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'complete', system_prompt: systemPrompt, messages: messages.map(m => ({ role: m.role, content: m.content })), max_tokens: maxTokens }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return (await res.json()).text || ''
  }
  throw new Error('Add your API key in Settings.')
}

// ── Résumé builder (Pro) ───────────────────────────────────────────────────--

export async function buildResume({ resumeText, jd, length, candidateName, links }) {
  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: resumePrompt({ resumeText, jd, length, candidateName, links }),
      maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    return extractJson(text)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'resume', resume_text: resumeText, jd, length, candidate_name: candidateName, links }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return res.json()
  }
  throw new Error('Add your API key in Settings to build a résumé.')
}

// ── Website builder (Pro) ──────────────────────────────────────────────────--

export async function buildWebsite({ resumeText, jd, candidateName, links }) {
  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: websitePrompt({ resumeText, jd, candidateName, links }),
      maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    return extractJson(text)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'website', resume_text: resumeText, jd, candidate_name: candidateName, links }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return res.json()
  }
  throw new Error('Add your API key in Settings to build a website.')
}

// ── Usage (free-tier quota) ────────────────────────────────────────────────--

export async function getUsage() {
  if (IS_LOCAL || getActiveKey() || !TRIAL_URL) return null
  try {
    const res = await fetch(`${TRIAL_URL}?usage=1`, { headers: await trialHeaders() })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}
