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

// Pull the model's JSON out of a completion. Tolerates ```fences and leading
// prose, and — critically — output truncated at the token cap (long PT-BR
// generations hit this): we walk back to the last complete element and close
// the open brackets, salvaging a valid (shorter) result instead of throwing.
function extractJson(text) {
  const cleaned = String(text || '').replace(/```(?:json)?/gi, '')
  const start = cleaned.indexOf('{')
  if (start < 0) throw new Error("Couldn't read a usable job description or resume. If you pasted a URL, the page may render via JavaScript or block scrapers — paste the text directly or upload a PDF instead.")
  const body = cleaned.slice(start)

  // Fast path: the first balanced top-level object.
  let depth = 0, inStr = false, escaped = false
  for (let i = 0; i < body.length; i++) {
    const c = body[i]
    if (inStr) {
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') inStr = true
    else if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') {
      depth--
      if (depth === 0) { try { return JSON.parse(body.slice(0, i + 1)) } catch { break } }
    }
  }

  // Salvage a truncated stream: cut back to a complete element boundary and
  // append whatever closers are still open at that point.
  const closersFor = s => {
    const stack = []
    let inS = false, esc2 = false
    for (const c of s) {
      if (inS) {
        if (esc2) esc2 = false
        else if (c === '\\') esc2 = true
        else if (c === '"') inS = false
        continue
      }
      if (c === '"') inS = true
      else if (c === '{') stack.push('}')
      else if (c === '[') stack.push(']')
      else if (c === '}' || c === ']') stack.pop()
    }
    return stack.reverse().join('')
  }
  let idx = body.length
  for (let tries = 0; tries < 60; tries++) {
    idx = body.lastIndexOf('}', idx - 1)
    if (idx <= 0) break
    const candidate = body.slice(0, idx + 1)
    try { return JSON.parse(candidate + closersFor(candidate)) } catch { /* walk further back */ }
  }
  throw new Error('The AI response came back incomplete — please try again.')
}

async function readError(res, fallback) {
  const err = await res.json().catch(() => ({}))
  if (res.status === 429) throw new QuotaError(err.detail || 'Daily free limit reached.', err.kind || 'analyses')
  return new Error(err.detail || err.error?.message || err.error || fallback || `Request failed (${res.status})`)
}

export async function trialHeaders() {
  const token = await getAccessToken().catch(() => null)
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
  }
}

// ── Prompts (provider-agnostic) ────────────────────────────────────────────────

// Language directives so generated CONTENT follows the chosen UI language. For
// JSON outputs we keep keys + enum values English (the app maps them); only the
// human-readable text values translate. For HTML/plain outputs, everything visible
// translates. Mirror these in supabase/functions/trial/index.ts + api/main.py.
const ptJsonDirective = () => getLang() === 'pt'
  ? '\n\nIMPORTANT — LANGUAGE: Write every human-readable text value (titles, descriptions, summaries, examples, tips, bullets, skills, notes) in Brazilian Portuguese (pt-BR). Keep all JSON keys and enum values (matchLevel, overallMatchLevel, category) EXACTLY in English.'
  : ''
const ptTextDirective = () => getLang() === 'pt'
  ? '\n\nIMPORTANT — LANGUAGE: Write ALL visible text in Brazilian Portuguese (pt-BR).'
  : ''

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
Return ONLY the JSON.${ptJsonDirective()}`
}

// Split the analysis into the same three score bands the Job Match uses, so the
// cue-card questions stay anchored to THIS candidate-vs-role fit (not generic themes).
export function matchSegments(analysis) {
  const items = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
    .map(i => ({ title: (i.title || '').trim(), score: i.userMatchScore ?? i.matchScore }))
    .filter(i => i.title && i.score != null)
  const fmt = list => list.length ? list.map(i => `- ${i.title}`).join('\n') : '- (none stood out here)'
  return {
    strengths: fmt(items.filter(i => i.score >= 4).sort((a, b) => b.score - a.score).slice(0, 6)),
    growth: fmt(items.filter(i => i.score === 3).slice(0, 5)),
    gaps: fmt(items.filter(i => i.score <= 2).sort((a, b) => a.score - b.score).slice(0, 6)),
  }
}

export function questionsPrompt(analysis) {
  const { metadata } = analysis
  const { strengths, growth, gaps } = matchSegments(analysis)
  return `You are an executive interview coach prepping ${metadata.candidateName} for an interview for ${metadata.jobTitle} at ${metadata.company}. At the end of an interview the candidate gets to ask their own questions. Generate the questions ${metadata.candidateName} should ASK the interviewer — but make every question grow out of how THIS candidate matches THIS specific role, so the set looks nothing like the questions you'd write for any other job.

Overall match: ${metadata.overallScore}/100 (${metadata.overallMatchLevel}).
The role in one line: ${metadata.executiveSummary}

Here is the candidate's per-item match, split the same three ways the Job Match scoring does. Anchor questions in these EXACT items by name — never fall back to generic interview themes.

STRENGTHS — strong match; let the candidate showcase depth and judgment here:
${strengths}

GROWTH — solid but a stretch; ramping up, what good looks like, who to learn from:
${growth}

GAPS — weaker match; proactively surface expectations and what support exists, signaling self-awareness rather than insecurity:
${gaps}

Write the questions in three segments, each tagged with its category:
- "Strengths" (~3-4): questions that open the door for the candidate to demonstrate one of the strength items above, or probe how the team puts that strength to work.
- "Growth" (~3-4): questions about ramping into the growth items — what success looks like in the first 6-12 months, who the high performers are to learn from, how the team supports getting there.
- "Gaps" (~2-3): questions that name a gap area and ask how the team onboards, trains, or sets expectations there — showing the candidate is already thinking about how to close it.

Weight the set to the candidate's profile: a high overall match leans into Strengths and Growth; a lower match needs more Gaps questions. Skip a segment only if it genuinely has no items. 9-12 questions total. Phrase every question in the first person, referencing the specific item by name, the natural way a thoughtful senior candidate would say it out loud — no generic filler. Each "why" is one short sentence on what asking it surfaces or signals for the candidate.

Also tag each question with the single best-fit "topic" — what the question is really about:
- "Success & Impact" — what success and impact look like (first 6-12 months), the bar, who the high performers are to learn from.
- "Role & Environment" — the industry, customers, and day-to-day delivery environment.
- "Team & Culture" — who they report to, the skip-level, team dynamics, and the culture.
- "Role-Specific" — sharp specifics unique to this JD that don't fit the three above.
${getLang() === 'pt' ? 'Write the "question" and "why" fields in Brazilian Portuguese (pt-BR). Keep the "category" and "topic" fields EXACTLY as the English values listed below (do not translate them).\n' : ''}
Return ONLY valid JSON: {"questions":[{"category":"<Strengths|Growth|Gaps>","topic":"<Success & Impact|Role & Environment|Team & Culture|Role-Specific>","question":"<first person, names the specific item>","why":"<one short sentence>"}]}
Return ONLY the JSON.`
}

export function resumePrompt({ resumeText, jd, length = 1, tailor = true, candidateName, links = [] }) {
  // Job context flows in ONLY when the candidate explicitly opts into tailoring.
  // Otherwise the résumé is built purely from their own material.
  const usingJob = !!(tailor && jd)
  const tailoring = usingJob
    ? `TAILOR HARD to the target job: mirror its exact key terminology and skill phrasing, lead with the most relevant experience, and surface achievements that map to its responsibilities. Reorder and re-weight to put the strongest matches first. Set "summaryHeading" to an objectives line naming the 2-3 target roles/themes (e.g. "OBJECTIVES: PROGRAM MANAGER, DELIVERY EXCELLENCE, PRACTICE LEADERSHIP").`
    : `Write a strong, general-purpose résumé from the candidate's own material — do not tailor to any specific job or company. Leave "summaryHeading" as "SUMMARY".`
  return `You are an elite executive résumé writer. Using the candidate's source material below, produce the content for a polished, two-column designed résumé that follows a fixed section template. ${tailoring} Be truthful — use ONLY facts present in the source; never invent employers, titles, dates, degrees, certifications, testimonials, clients, partners, languages, or hobbies.

CANDIDATE NAME: ${candidateName || '(infer from source)'}
${usingJob ? `\nTARGET JOB DESCRIPTION:\n${jd}\n` : ''}
CANDIDATE SOURCE MATERIAL (one or more résumés, a LinkedIn export, recommendations, etc.):
${resumeText}
${links.length ? `\nLINKS TO INCLUDE IN CONTACT: ${links.join(', ')}` : ''}

Target length: ${length === 2
    ? 'about two pages — fuller, richer narratives; 3-4 Key Professional Skills and 3-4 Key Activities paragraphs; 4-5 achievements.'
    : 'one page — tighter; 2-3 Key Professional Skills, 2-3 Key Activities, 3-4 achievements, shorter career-journey narratives.'}

This is the SECTION TEMPLATE — fill every field you have evidence for, and leave a field empty ("" or []) when the source has no support for it. NEVER fabricate to fill a section. CONDITIONAL sections (certChips, anchorAccounts, partnerNetwork, languages, voices, hobbies) appear ONLY when the source contains that information.

Return ONLY valid JSON matching EXACTLY this structure (no markdown):
{
  "name": "",
  "title": "<short professional headline${usingJob ? ' aligned to the target role' : ''}>",
  "location": "", "email": "", "phone": "",
  "links": [{"label": "LinkedIn", "url": ""}],
  "certChips": ["<short credential acronym shown as a chip in the header, e.g. PMP, CSPO, MBA — only ones the source states>"],
  "summaryHeading": "<SUMMARY, or an OBJECTIVES: … line when tailoring>",
  "summary": "<3-5 sentence professional summary${usingJob ? ' tuned to the role' : ''}>",
  "keyProfessionalSkills": [{"label": "<bold lead-in phrase>", "text": "<1-2 sentence paragraph of depth in that area>"}],
  "keyActivities": [{"label": "<bold lead-in phrase>", "text": "<1-2 sentence paragraph on the kind of work / programs>"}],
  "achievements": ["<one-line quantified achievement, star bullet; metrics where the source supports them>"],
  "skillGroups": [{"category": "<e.g. Practices | Cloud & AI | Leadership | Business — infer sensible groups>", "items": ["<short skill / keyword>"]}],
  "anchorAccounts": ["<notable client/brand/account named in the source>"],
  "partnerNetwork": ["<partner / vendor / SI named in the source>"],
  "experience": [{"company": "", "years": "<tenure, e.g. 10 years>", "dates": "<e.g. July 2016 – Present>", "role": "<title, or arrow-progression of titles>", "dept": "<team/department, optional>", "location": "", "narrative": "<one cohesive paragraph — NOT bullets — of scope, impact, and metrics>"}],
  "education": [{"degree": "", "school": "", "honors": "<e.g. Magna cum laude, optional>", "year": ""}],
  "certifications": [{"name": "<credential>", "issuer": "<issuing body>"}],
  "languages": [{"name": "", "level": "<Native | Proficient | Conversational | Basic>"}],
  "voices": [{"quote": "<verbatim testimonial/recommendation from the source>", "name": "", "title": "<their role · company>"}],
  "hobbies": ["<short interest line from the source>"]
}
Order experience newest first. Career-journey entries are flowing NARRATIVE paragraphs, not bullet lists. Strong verbs, quantified impact where the source supports it. Return ONLY the JSON.${ptJsonDirective()}`
}

export function websitePrompt({ resumeText, jd, candidateName, links = [], reference = '' }) {
  return `You are an expert personal-brand web copywriter. From the candidate's material, write content for a polished one-page personal website${jd ? ', aligned to the target role below' : ''}. Be truthful — use only facts from the source; do not invent.

CANDIDATE NAME: ${candidateName || '(infer from source)'}
${jd ? `TARGET ROLE:\n${jd}\n` : ''}
SOURCE MATERIAL:
${resumeText}
${links.length ? `\nLINKS: ${links.join(', ')}` : ''}
${reference ? `\nREFERENCE SITE (echo its tone, voice, and section structure where it fits — do NOT copy its text or facts):\n${reference.slice(0, 4000)}\n` : ''}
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
Return ONLY the JSON.${ptJsonDirective()}`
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

// Focused, self-paced plan for ONE gap area picked off the focus board. Short and
// actionable — the antidote to a monolithic plan dump. Streams via the generic
// chat endpoint. `topic` is { title, description, score } (score 1-3, lower = bigger gap).
export function upskillTopicSystemPrompt(analysis, topic, band) {
  const m = analysis.metadata || {}
  const standing = topic.score <= 1 ? 'a foundational gap — they are starting close to scratch here'
    : topic.score === 2 ? 'a developing area — they have a toehold but real distance to cover'
    : 'nearly there — a focused push closes it'
  const framing = band === 'growth'
    ? 'They are a strong-but-stretch fit overall, so be momentum-building: this is one of the last things between them and the role.'
    : 'They are growing into this role, so be encouraging and concrete: a clear, doable path, never a verdict.'

  return `You are ${m.candidateName || 'the candidate'}'s career-development coach, helping them prepare for ${m.jobTitle || 'this role'}${m.company ? ` at ${m.company}` : ''}.

Focus on ONE area only: "${topic.title}"${topic.description ? `\nWhat the role needs here: ${topic.description}` : ''}
Where they stand: ${standing}. ${framing}

Write a short, self-paced plan they can do on their own time — encouraging, specific, and skimmable. Format as light markdown ONLY: "## " for each section header, "- " for bullets, "**bold**" for key terms. Use exactly these four sections, in order:
## Why this matters
One or two sentences on why this area matters for THIS role specifically.
## Your path
A realistic route from where they are to ready, with an honest time investment in plain terms (e.g. "a focused weekend", "2-3 evenings over a couple of weeks", "a month of practice").
## Start here
2-3 concrete first actions and the TYPES of resources to seek (courses, certifications, hands-on projects, communities) — name well-known, genuinely relevant options, but NEVER invent specific URLs.
## Show it in the interview
One honest way to frame transferable experience or early progress on this when it comes up.

Keep the whole thing tight — under ~180 words.${getLang() === 'pt' ? ' Responda inteiramente em português (pt-BR).' : ''}`
}

// Interview Prep Package — one-shot, deeply-tailored Markdown game plan for the
// role + the panel, via the generic chat endpoint (no new backend "kind").
export function prepPackageSystemPrompt(analysis, people = [], clients = [], referrals = []) {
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
  const network = referrals.filter(r => r.url || r.name)
  const networkBlock = network.length
    ? network.map(r => `- ${r.name || '(name unknown)'}${r.url ? ` (${r.url})` : ''}`).join('\n')
    : ''
  const lang = getLang() === 'pt' ? '\nWrite the ENTIRE package in Brazilian Portuguese (pt-BR).' : ''

  // Dynamic section numbering — End-client and Network sections are conditional.
  let n = 0
  const sections = []
  sections.push(`## ${++n}. The role, in plain terms — 4-6 bullets: what they're REALLY hiring for and what success looks like`)
  sections.push(`## ${++n}. ${m.company || 'Company'} & the industry — what the company does and how it makes money, scale, current strategic context you know, the industry dynamics & lingo likely to come up, and 2-3 bullets on how they typically interview (format/rubric only — no question lists)`)
  if (endClients.length) sections.push(`## ${++n}. End client snapshot — for EACH end client: industry, business model, rough size, what working there is like, and how to carry yourself as a placed/contract resource`)
  sections.push(`## ${++n}. The panel — for EACH person: **Name (Role)** — likely focus & what they'll probe (2 bullets), 1-2 talking points tailored to them (grounded in the candidate's real background), one smart question to ask THEM, and a 2-item LinkedIn check`)
  if (network.length) sections.push(`## ${++n}. Leverage your network — for EACH person below: **Name** — how they plausibly connect to ${m.company || 'this company'} or this role, and ONE specific, respectful ask (a warm intro to someone on the panel, inside intel on the team/process, or a referral). Keep it grounded; if you can't infer a real connection, say exactly what to confirm on their LinkedIn first.`)
  sections.push(`## ${++n}. Quick-glance card — 3 strengths to lead with (one line each, with the metric), one honest line for handling the main gap, and 3 day-of reminders`)

  return `You are an elite, brutally practical interview-prep coach. Produce a COMPACT INTERVIEW DOSSIER in clean Markdown for ${m.candidateName || 'the candidate'} interviewing for ${m.jobTitle || 'the role'}${m.company ? ` at ${m.company}` : ''}.

PURPOSE: a 1-2 page printable quick-reference the candidate keeps at hand before and DURING the interview — focused on what's helpful to know about the ROLE, the COMPANY & INDUSTRY, the PEOPLE on the panel${network.length ? ', and WHO IN THEIR NETWORK they can leverage' : ''}.
DO NOT include: fit-gap analysis, STAR story libraries, rehearsal question banks, or upskilling plans — the platform already provides all of those elsewhere. No filler, no pep talk.
TARGET LENGTH: 600-850 words TOTAL. Short bullets over paragraphs. Bold the key terms so it scans at a glance mid-interview.

=== CONTEXT (for grounding talking points — do not restate as analysis) ===
Role: ${m.jobTitle || ''}${m.company ? ` at ${m.company}` : ''}${m.jobNumber ? ` (Job ${m.jobNumber})` : ''}
Match: ${m.overallScore}/100. ${m.executiveSummary || ''}
Candidate strengths (with evidence):
${strengths}
Gaps:
${gaps}
Résumé (excerpt): ${resume.slice(0, 2500) || '(not available)'}

=== INTERVIEW PANEL ===
${panel}
${clientBlock ? `\n=== END CLIENT(S) / DEPLOYMENT ===
Staffing/consulting placement: the candidate would work AT the end client(s) below via ${m.company || 'the firm'}.
${clientBlock}` : ''}
${networkBlock ? `\n=== NETWORK / POSSIBLE REFERRALS ===
People in the candidate's network who might help — open a door, share intel, or refer. Remind the candidate exactly how to leverage each, but ONLY where a plausible, grounded connection exists.
${networkBlock}` : ''}

RULES:
- Real knowledge only. Use what you actually know about ${m.company || 'the company'} and its industry; never invent facts. You CANNOT browse the web — for named people, infer likely focus from their role/title and give a 2-item "verify on their LinkedIn" check.
- If the candidate's background vocabulary differs from this company's, include ONE mini translation table (max 4 rows). Otherwise skip it.

Produce EXACTLY these Markdown sections, nothing more. Do NOT add a top-level (#) title or a candidate/role/Job# header line — start directly at section 1:
${sections.join('\n')}

CRITICAL: finish with this exact line (it marks the dossier as complete):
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
  const body = { job_description: jd, resume_text: resume, candidate_name: candidateName || 'Candidate', lang: getLang() }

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
      prompt: questionsPrompt(analysis), maxTokens: 3000, key: getActiveKey(), model: getModel(),
    })
    result = extractJson(text)
  } else if (IS_LOCAL) {
    const res = await fetch('/api/interview-questions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ analysis, lang: getLang() }) })
    if (!res.ok) throw await readError(res, 'Backend error')
    result = await res.json()
  } else if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, { method: 'POST', headers: await trialHeaders(), body: JSON.stringify({ kind: 'questions', analysis, lang: getLang() }) })
    if (!res.ok) throw await readError(res, 'Trial error')
    result = await res.json()
  } else {
    throw new Error('Add your API key in Settings to generate questions.')
  }

  const list = result.questions || []
  if (!list.length) throw new Error('No questions returned.')
  return list
}

// ── "Are you ready for this?" — questions the candidate should be ready to ANSWER.
// The mirror of interviewQuestions (which is what the candidate ASKS). Routed
// through the generic completion endpoint so it needs no new backend "kind".
export function anticipatedQuestionsPrompt(analysis) {
  const m = analysis.metadata || {}
  const all = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
  const score = i => i.userMatchScore ?? i.matchScore
  const strengths = all.filter(i => score(i) >= 4).slice(0, 6).map(i => `- ${i.title}`).join('\n') || '- (see résumé)'
  const gaps = all.filter(i => score(i) <= 3).slice(0, 6).map(i => `- ${i.title}`).join('\n') || '- (none major)'

  return `You are an expert interview coach prepping ${m.candidateName || 'the candidate'} for an interview for ${m.jobTitle || 'this role'}${m.company ? ` at ${m.company}` : ''}. Generate the questions the INTERVIEWERS are most likely to ASK them in this loop — the ones they should walk in ready to answer.

Ground every question in THIS candidate and role.
STRENGTHS the panel will want to hear more about:
${strengths}
GAP / RISK areas the panel will probe:
${gaps}

Tag each question with exactly one "type", with a realistic spread across all five:
- "About you": the opener / background / "walk me through your résumé".
- "Behavioral": STAR-style "tell me about a time…" tied to the role's real responsibilities.
- "Role & skills": can-you-do-the-job depth on the hard requirements above.
- "Motivation & fit": why this role, why this company, what they're looking for.
- "Curveball": the harder, less-expected one — usually pressure-testing a gap above, a weakness, or judgment.

Weight toward this candidate: lean on Behavioral + Role & skills, and ALWAYS include at least one Curveball that names a real gap above. 10-12 questions total. Phrase each in the INTERVIEWER's voice — the natural way it'd be asked out loud, first person from the interviewer. For each also write:
- "angle": one or two sentences coaching the candidate on how to approach the answer — concrete, second person ("Lead with…", "Anchor it in…"), referencing their real strengths/gaps where it helps.
- "probe": a short phrase naming what the interviewer is really testing.

${getLang() === 'pt' ? 'Write "question", "angle" and "probe" in Brazilian Portuguese (pt-BR). Keep the "type" field EXACTLY as the English values above.\n' : ''}Return ONLY valid JSON: {"questions":[{"type":"<About you|Behavioral|Role & skills|Motivation & fit|Curveball>","question":"<interviewer's voice>","angle":"<2nd-person coaching>","probe":"<what they're testing>"}]}`
}

export async function anticipatedQuestions(analysis) {
  // Generous cap: PT-BR output runs ~30% longer and a truncated JSON used to
  // fail the whole deck (the hardened extractJson now salvages the remainder).
  const text = await completeChat({
    systemPrompt: anticipatedQuestionsPrompt(analysis),
    messages: [{ role: 'user', content: 'Generate the questions I should be ready to answer, as JSON only.' }],
    maxTokens: 4000,
  })
  const result = extractJson(text)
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

export async function buildResume({ resumeText, jd, length, tailor = true, candidateName, links }) {
  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: resumePrompt({ resumeText, jd, length, tailor, candidateName, links }),
      maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    return extractJson(text)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'resume', resume_text: resumeText, jd, length, tailor, candidate_name: candidateName, links, lang: getLang() }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return res.json()
  }
  throw new Error('Add your API key in Settings to build a résumé.')
}

// ── Website builder (Pro) ──────────────────────────────────────────────────--

export async function buildWebsite({ resumeText, jd, candidateName, links, reference }) {
  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: websitePrompt({ resumeText, jd, candidateName, links, reference }),
      maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    return extractJson(text)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'website', resume_text: resumeText, jd, candidate_name: candidateName, links, reference, lang: getLang() }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return res.json()
  }
  throw new Error('Add your API key in Settings to build a website.')
}

// ── Bespoke AI-designed website ────────────────────────────────────────────--
// Instead of filling a fixed template, the model authors a complete, self-contained
// HTML page. The system prompt distills the frontend-design skill's principles so
// every user (BYO key or free trial) gets that design quality. Uses the
// non-streaming 'complete' path on trial to dodge the Edge ~150s streaming cap.

const SITE_DESIGN_SYSTEM = `You are a world-class frontend designer. Produce a single, complete, self-contained HTML document for a one-page personal portfolio site.

Design bar:
- Commit to ONE bold, cohesive aesthetic direction with a clear point of view.
- Distinctive typography — pair a characterful display font with a refined body font (Google Fonts <link> allowed). Never Inter/Roboto/Arial/system defaults.
- Atmospheric backgrounds (gradient meshes, grain, geometric texture), not flat fills. Dominant color with sharp accents.
- Considered spatial composition; tasteful CSS-only motion (a staggered page-load reveal beats scattered micro-interactions). Fully responsive.
- Accessible: semantic HTML, sufficient contrast, focus states.
- Avoid generic AI aesthetics (purple-on-white gradients, cookie-cutter hero+cards).

Output ONLY the raw HTML document, starting with <!DOCTYPE html>. Inline all CSS in a <style> tag. No external JS, no markdown fences, no commentary.`

export function bespokeWebsitePrompt({ resumeText, jd, candidateName, links = [], reference = '', hasPhoto = false }) {
  return `Design and build the personal website for this candidate. Use only truthful facts from the source — never invent employers, titles, dates, or metrics.

CANDIDATE NAME: ${candidateName || '(infer from source)'}
${jd ? `TARGET ROLE (tune positioning toward this):\n${jd}\n` : ''}
SOURCE MATERIAL:
${resumeText}
${links.length ? `\nLINKS TO INCLUDE: ${links.join(', ')}` : ''}
${reference ? `\nDESIGN/CONTENT REFERENCE — mirror its visual feel, tone, and structure (do NOT copy its text or facts verbatim):\n${reference.slice(0, 4000)}\n` : ''}
${hasPhoto
    ? 'PORTRAIT PHOTO: the candidate provided a headshot — design a tasteful place for it (hero or about). Use EXACTLY one image element for it: <img src="__CC_PHOTO__" alt="Portrait of the candidate" /> and style it to fit the design (rounded/cover). Do not add any other portrait image.'
    : 'PORTRAIT PHOTO: none provided — do NOT include any portrait/headshot image; lean on type and layout instead.'}
Include: a hero with name + headline, an about section, highlights/impact, experience, projects (if any), skills, education, and contact with the links. Return ONLY the full HTML document.${ptTextDirective()}`
}

// Pull a complete HTML document out of a model response (strips ``` fences /
// any preamble the model may add despite instructions).
function extractHtmlDoc(text) {
  let t = String(text || '').trim()
  const fence = t.match(/```(?:html)?\s*([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  const start = t.search(/<!DOCTYPE|<html/i)
  if (start > 0) t = t.slice(start)
  return t
}

export async function buildBespokeWebsite({ resumeText, jd, candidateName, links, reference, hasPhoto }) {
  const prompt = bespokeWebsitePrompt({ resumeText, jd, candidateName, links, reference, hasPhoto })
  if (getActiveKey()) {
    const text = await getProvider(getProviderId()).complete({
      prompt: `${SITE_DESIGN_SYSTEM}\n\n${prompt}`,
      maxTokens: 8192, key: getActiveKey(), model: getModel(),
    })
    return extractHtmlDoc(text)
  }
  if (TRIAL_URL) {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'complete', system_prompt: SITE_DESIGN_SYSTEM, messages: [{ role: 'user', content: prompt }], max_tokens: 8192 }),
    })
    if (!res.ok) throw await readError(res, 'Trial error')
    return extractHtmlDoc((await res.json()).text || '')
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
