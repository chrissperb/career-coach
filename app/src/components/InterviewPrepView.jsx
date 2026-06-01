import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { Send, RefreshCw, ChevronRight, ChevronLeft, Copy, Check, Sparkles, HelpCircle, Pin, StickyNote, X } from 'lucide-react'

// ── Per-analysis interviewer questions: cache so each job/resume keeps its own set ──
const questionsKey = id => `interviewer_questions_${id}`
const pinsKey = id => `interviewer_pins_${id}`

function loadPins(id) {
  try {
    const stored = localStorage.getItem(pinsKey(id))
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return []
}

function savePins(id, pins) {
  try { localStorage.setItem(pinsKey(id), JSON.stringify(pins)) } catch {}
}

function sortByCategory(a, b) {
  const ia = QUESTION_CATEGORY_ORDER.indexOf(a.category)
  const ib = QUESTION_CATEGORY_ORDER.indexOf(b.category)
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
}

function loadCachedQuestions(id) {
  try {
    const stored = localStorage.getItem(questionsKey(id))
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
  } catch {}
  return null
}

function cacheQuestions(id, questions) {
  try { localStorage.setItem(questionsKey(id), JSON.stringify(questions)) } catch {}
}

const QUESTION_CATEGORY_ORDER = ['Success & Impact', 'Role & Environment', 'Team & Culture', 'Role-Specific']

// Prompt used only in production (no backend) — local dev uses /api/interview-questions
function buildQuestionsPrompt(analysis) {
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

Return ONLY valid JSON: {"questions":[{"category":"<Success & Impact|Role & Environment|Team & Culture|Role-Specific>","question":"<first person>","why":"<one short sentence>"}]}
Return ONLY the JSON.`
}

const STARTER_PROMPTS = [
  { label: 'Full Mock Interview', prompt: 'Let\'s do a full mock interview. Start by asking me your first question.' },
  { label: 'Governance & Standards', prompt: 'I want to practice questions about delivery governance, operating rhythm, and delivery standards.' },
  { label: 'AI & Agentic Solutions', prompt: 'Ask me questions about my AI agent work and how I\'d approach driving AI infusion in ISD delivery.' },
  { label: 'Risk Management', prompt: 'Let\'s focus on risk management, compliance, and my experience as team lead for the Americas segment.' },
  { label: 'Financial Excellence', prompt: 'I want to practice the financial management and operational excellence questions.' },
  { label: 'Stakeholder Stories', prompt: 'Help me refine my stakeholder management stories — especially executive-level influence examples.' },
  { label: 'Tell Me About Yourself', prompt: 'Start with "Tell me about yourself" and coach me on how to best position my background for this role.' },
  { label: 'Why This Role?', prompt: 'Ask me why I want this specific role and help me craft a compelling, authentic answer.' },
]

function buildSystemPrompt(analysis) {
  const { metadata, responsibilities, requiredQualifications, preferredQualifications } = analysis

  const respList = responsibilities.map(r => `- ${r.title}: ${r.description}`).join('\n')
  const qualList = [...requiredQualifications, ...preferredQualifications].map(q => `- ${q.title}`).join('\n')

  return `You are an experienced Microsoft hiring manager and career coach helping ${metadata.candidateName} prepare for a mock interview for the role of ${metadata.jobTitle} at ${metadata.company}.

ROLE CONTEXT:
${metadata.executiveSummary}

KEY RESPONSIBILITIES:
${respList}

QUALIFICATIONS SOUGHT:
${qualList}

CANDIDATE BACKGROUND:
${metadata.candidateName} has 25 years of IT career experience, 10 of which were spent at Microsoft ISD as Principal Project Manager. Key strengths:
- Deep MCEM governance and ISD operational expertise
- Built 3 production AI Agents (Delivery Agent, Pursuit Agent, Sales Agent) for portfolio monitoring
- Team Lead, Risk Management & Compliance, Americas Enterprise Segment (OGE&TMG portfolio)
- Championed 10+ Global ISD initiatives
- Certifications: PMP, CSPO, CSM, ITIL, CMMI SCAMPI A&B, MBA

COACHING GUIDELINES:
1. Conduct the interview in a realistic but supportive tone — you want the candidate to succeed
2. Ask one focused question at a time
3. After the candidate answers, provide specific constructive feedback:
   - What landed well
   - Where they could be more concrete (add metrics, specific project names, outcomes)
   - Alternative framings that might resonate better with a hiring panel
4. Suggest STAR format (Situation, Task, Action, Result) when appropriate
5. Note where their AI agent work or ISD tenure is a unique differentiator worth emphasizing
6. After 2-3 questions on a topic, offer to shift to a new area or continue
7. Respond in plain text — no markdown headers, but bullet points are fine
8. Keep responses focused and conversational, not lecture-style

Start by responding to whatever the candidate says to kick off the session.`
}

// Post-it paper themes per question category (fixed light "sticky note" colors)
const QUESTION_THEMES = {
  'Success & Impact':   { bg: '#fefce8', strip: '#fbbf24', inkMed: '#78350f', inkLight: '#92400e', divider: '#fde68a' },
  'Role & Environment': { bg: '#f0fdf4', strip: '#4ade80', inkMed: '#166534', inkLight: '#14532d', divider: '#bbf7d0' },
  'Team & Culture':     { bg: '#fdf4ff', strip: '#c084fc', inkMed: '#581c87', inkLight: '#6b21a8', divider: '#e9d5ff' },
  'Role-Specific':      { bg: '#eff6ff', strip: '#60a5fa', inkMed: '#1e3a8a', inkLight: '#1e40af', divider: '#bfdbfe' },
}
const DEFAULT_QUESTION_THEME = QUESTION_THEMES['Success & Impact']

function QuestionsCarousel({ questions, loading, error, onRegenerate, onRefine, canGenerate, pins, onTogglePin }) {
  const [index, setIndex] = useState(0)
  const [copied, setCopied] = useState(false)

  // Order questions by category so browsing feels coherent
  const ordered = useMemo(() => {
    if (!questions) return []
    return [...questions].sort(sortByCategory)
  }, [questions])

  const total = ordered.length

  useEffect(() => { setIndex(0); setCopied(false) }, [ordered])

  const go = useCallback((dir) => {
    if (!total) return
    setIndex(i => (i + dir + total) % total)
    setCopied(false)
  }, [total])

  useEffect(() => {
    function onKey(e) {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  if (loading && !total) {
    return (
      <div className="w-full max-w-xl text-center py-12">
        <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
        <p className="text-sm text-slate-500 mt-3">Preparing questions tailored to this role…</p>
      </div>
    )
  }
  if (!total) {
    return (
      <div className="w-full max-w-xl text-center py-12">
        {error
          ? <p className="text-sm text-rose-400/80">{error}</p>
          : <p className="text-sm text-slate-500">{canGenerate ? 'No questions yet.' : 'Add your API key in the sidebar to generate questions.'}</p>}
        {canGenerate && (
          <button onClick={onRegenerate} className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> {error ? 'Try again' : 'Generate questions'}
          </button>
        )}
      </div>
    )
  }

  const q = ordered[index]
  const theme = QUESTION_THEMES[q.category] || DEFAULT_QUESTION_THEME
  const rotation = (index % 2 === 0 ? -1 : 1) * 1.1
  const pinned = pins?.includes(q.question)

  function copyQ() {
    navigator.clipboard.writeText(q.question)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="w-full max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 px-1">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-400" />
          <h3 className="text-slate-200" style={{ fontFamily: 'Caveat, cursive', fontSize: '24px', fontWeight: 700, letterSpacing: '0.02em' }}>
            Questions for the Interviewer
          </h3>
        </div>
        <button onClick={onRegenerate} disabled={loading} title="Regenerate set" className="text-slate-500 hover:text-indigo-400 disabled:opacity-40 transition-colors flex items-center gap-1.5 text-xs">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Regenerate
        </button>
      </div>

      {/* Card with flanking arrows */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button onClick={() => go(-1)} aria-label="Previous question"
          className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 hover:border-indigo-500/50 flex items-center justify-center transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0 flex justify-center">
          <div
            key={index}
            className="postit-card overflow-hidden carousel-card-in w-full relative"
            style={{
              backgroundColor: theme.bg,
              transform: `rotate(${rotation}deg)`,
              boxShadow: '2px 6px 18px rgba(0,0,0,0.20), 0 1px 3px rgba(0,0,0,0.10)',
              borderRadius: '4px',
              maxWidth: '540px',
            }}
          >
            <div style={{ height: '8px', backgroundColor: theme.strip, opacity: 0.85 }} />
            {onTogglePin && (
              <button
                onClick={() => onTogglePin(q.question)}
                title={pinned ? 'Unpin from cue cards' : 'Pin to cue cards'}
                aria-label={pinned ? 'Unpin question' : 'Pin question'}
                className="absolute top-3 right-3 transition-transform hover:scale-110"
                style={{ color: theme.inkMed }}
              >
                <Pin className="w-4 h-4" style={{ fill: pinned ? 'currentColor' : 'none', opacity: pinned ? 1 : 0.4, transform: pinned ? 'rotate(0deg)' : 'rotate(20deg)' }} />
              </button>
            )}
            <div className="px-6 pt-5 pb-5">
              <span className="inline-block text-xs font-bold uppercase mb-3 opacity-60" style={{ color: theme.inkMed, letterSpacing: '0.12em', paddingRight: '24px' }}>
                {q.category}
              </span>
              <p className="leading-snug" style={{ color: theme.inkMed, fontFamily: 'Caveat, cursive', fontSize: '27px', fontWeight: 600 }}>
                {q.question}
              </p>
              {q.why && (
                <div style={{ borderTop: `1px dashed ${theme.divider}`, marginTop: '16px', paddingTop: '12px' }}>
                  <span className="block mb-1 opacity-60" style={{ fontFamily: 'Caveat, cursive', fontSize: '15px', fontWeight: 600, color: theme.inkMed }}>
                    ✎ why ask this
                  </span>
                  <p className="opacity-80" style={{ color: theme.inkLight, fontSize: '13px', lineHeight: 1.5 }}>{q.why}</p>
                </div>
              )}
              <div className="flex items-center gap-5 mt-5">
                <button onClick={copyQ} className="flex items-center gap-1.5 text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity" style={{ color: theme.inkMed }}>
                  {copied ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
                </button>
                <button onClick={() => onRefine(q.question)} className="flex items-center gap-1.5 text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity" style={{ color: theme.inkMed }}>
                  <Sparkles className="w-3.5 h-3.5" /> Refine with coach
                </button>
              </div>
            </div>
          </div>
        </div>

        <button onClick={() => go(1)} aria-label="Next question"
          className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 hover:border-indigo-500/50 flex items-center justify-center transition-all">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Counter + dots */}
      <div className="flex flex-col items-center gap-2 mt-5">
        <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-xs">
          {ordered.map((_, i) => (
            <button key={i} onClick={() => { setIndex(i); setCopied(false) }} aria-label={`Go to question ${i + 1}`}
              className="rounded-full transition-all"
              style={{ width: i === index ? '18px' : '7px', height: '7px', backgroundColor: i === index ? '#818cf8' : 'rgba(148,163,184,0.35)' }} />
          ))}
        </div>
        <span className="text-xs text-slate-500">{index + 1} / {total} · use ← → to browse</span>
      </div>
    </div>
  )
}

function FullscreenCueCards({ questions, pins, onTogglePin, onClose, loading, onRegenerate }) {
  const ordered = useMemo(() => [...(questions || [])].sort(sortByCategory), [questions])
  const pinnedList = ordered.filter(q => pins.includes(q.question))
  const [filter, setFilter] = useState(pinnedList.length ? 'pinned' : 'all')

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const shown = filter === 'pinned' ? pinnedList : ordered

  function FilterBtn({ id, children }) {
    const active = filter === id
    return (
      <button
        onClick={() => setFilter(id)}
        className={`px-3 py-1 rounded-md transition-colors ${active ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
      >
        {children}
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-surface-900/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <StickyNote className="w-5 h-5 text-indigo-400" />
          <h2 className="text-slate-100" style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700, letterSpacing: '0.02em' }}>
            Question Cue Cards
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg bg-surface-800 border border-slate-700/50 p-0.5 text-xs font-medium">
            <FilterBtn id="all">All {ordered.length}</FilterBtn>
            <FilterBtn id="pinned">📌 Pinned {pinnedList.length}</FilterBtn>
          </div>
          <button onClick={onClose} aria-label="Close cue cards" title="Close (Esc)"
            className="w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 hover:border-indigo-500/50 flex items-center justify-center transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {shown.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6">
            {filter === 'pinned' ? (
              <p className="text-sm text-slate-400 max-w-sm">
                No pinned questions yet. Tap the <Pin className="inline w-3.5 h-3.5 -mt-0.5" /> on any cue card to pin your favorites here for quick reference during the interview.
              </p>
            ) : loading ? (
              <>
                <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-sm text-slate-500">Generating questions…</p>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-400">No questions yet.</p>
                {onRegenerate && (
                  <button onClick={onRegenerate} className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Generate questions
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
            {shown.map((q, i) => {
              const theme = QUESTION_THEMES[q.category] || DEFAULT_QUESTION_THEME
              const pinned = pins.includes(q.question)
              return (
                <div
                  key={q.question}
                  className="postit-card overflow-hidden relative"
                  style={{
                    backgroundColor: theme.bg,
                    transform: `rotate(${(i % 2 === 0 ? -1 : 1) * 0.6}deg)`,
                    boxShadow: '2px 6px 16px rgba(0,0,0,0.22), 0 1px 3px rgba(0,0,0,0.10)',
                    borderRadius: '4px',
                  }}
                >
                  <div style={{ height: '8px', backgroundColor: theme.strip, opacity: 0.85 }} />
                  <button
                    onClick={() => onTogglePin(q.question)}
                    title={pinned ? 'Unpin' : 'Pin to cue cards'}
                    aria-label={pinned ? 'Unpin question' : 'Pin question'}
                    className="absolute top-2.5 right-2.5 transition-transform hover:scale-110"
                    style={{ color: theme.inkMed }}
                  >
                    <Pin className="w-4 h-4" style={{ fill: pinned ? 'currentColor' : 'none', opacity: pinned ? 1 : 0.4, transform: pinned ? 'rotate(0deg)' : 'rotate(20deg)' }} />
                  </button>
                  <div className="px-5 pt-4 pb-5">
                    <span className="inline-block text-[11px] font-bold uppercase mb-2 opacity-60" style={{ color: theme.inkMed, letterSpacing: '0.1em', paddingRight: '22px' }}>
                      {q.category}
                    </span>
                    <p className="leading-snug" style={{ color: theme.inkMed, fontFamily: 'Caveat, cursive', fontSize: '23px', fontWeight: 600 }}>
                      {q.question}
                    </p>
                    {q.why && (
                      <p className="mt-2 opacity-75" style={{ color: theme.inkLight, fontSize: '12px', lineHeight: 1.5 }}>{q.why}</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
        isUser ? 'bg-indigo-600 text-white' : 'bg-surface-700 text-slate-300'
      }`}>
        {isUser ? 'Me' : 'AI'}
      </div>
      <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
        isUser
          ? 'bg-indigo-600 text-white rounded-tr-sm'
          : 'bg-surface-800 text-slate-300 rounded-tl-sm border border-slate-700/50'
      } ${msg.streaming ? 'typing-cursor' : ''}`}>
        <div className="prose-chat whitespace-pre-wrap">{msg.content}</div>
      </div>
    </div>
  )
}

const IS_LOCAL = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

export default function InterviewPrepView({ analysis }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('anthropic_api_key') || '')
  const [showKeyInput, setShowKeyInput] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  // ── Questions to ask the interviewer (per-analysis) ──
  const [questions, setQuestions] = useState(() => loadCachedQuestions(analysis.id))
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [questionsError, setQuestionsError] = useState('')
  const [pins, setPins] = useState(() => loadPins(analysis.id))
  const [showCueCards, setShowCueCards] = useState(false)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load cached questions + pins when switching analyses; auto-generate the first time.
  useEffect(() => {
    const cached = loadCachedQuestions(analysis.id)
    setQuestions(cached)
    setQuestionsError('')
    setPins(loadPins(analysis.id))
    setShowCueCards(false)
    if (!cached && (IS_LOCAL || apiKey)) generateQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis.id])

  function togglePin(questionText) {
    setPins(prev => {
      const next = prev.includes(questionText)
        ? prev.filter(p => p !== questionText)
        : [...prev, questionText]
      savePins(analysis.id, next)
      return next
    })
  }

  async function generateQuestions() {
    setQuestionsLoading(true)
    setQuestionsError('')
    try {
      let result
      if (IS_LOCAL) {
        const response = await fetch('/api/interview-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ analysis }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.detail || `Backend error ${response.status}`)
        }
        result = await response.json()
      } else {
        const key = apiKey || localStorage.getItem('anthropic_api_key')
        if (!key) throw new Error('Enter your Anthropic API key to generate questions.')
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 1500,
            messages: [{ role: 'user', content: buildQuestionsPrompt(analysis) }],
          }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.error?.message || 'API error')
        }
        const data = await response.json()
        const text = (data.content || []).map(b => b.text || '').join('')
        const match = text.match(/\{[\s\S]*\}/)
        if (!match) throw new Error('Could not parse questions from response.')
        result = JSON.parse(match[0])
      }
      const list = result.questions || []
      if (!list.length) throw new Error('No questions returned.')
      setQuestions(list)
      cacheQuestions(analysis.id, list)
    } catch (err) {
      setQuestionsError(err.message)
    } finally {
      setQuestionsLoading(false)
    }
  }

  function refineWithCoach(q) {
    sendMessage(`At the end of my interview I'm planning to ask the interviewer: "${q}"\n\nHelp me sharpen it — is it well-targeted for this role, and suggest a stronger or more specific phrasing if useful.`)
  }

  function saveApiKey(key) {
    setApiKey(key)
    localStorage.setItem('anthropic_api_key', key)
  }

  async function sendMessage(userContent) {
    if (!userContent.trim()) return

    const userMsg = { role: 'user', content: userContent }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true }])

    try {
      const systemPrompt = buildSystemPrompt(analysis)
      const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }))
      let accumulated = ''

      if (IS_LOCAL) {
        // ── Local dev: proxy through FastAPI backend (Claude Code OAuth) ──
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, system_prompt: systemPrompt }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.detail || `Backend error ${response.status}`)
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          accumulated += decoder.decode(value, { stream: true })
          setMessages(prev => prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: accumulated } : m
          ))
        }
      } else {
        // ── Production: direct Anthropic API with user-provided key ──
        const key = apiKey || localStorage.getItem('anthropic_api_key')
        if (!key) {
          throw new Error('Enter your Anthropic API key in the sidebar to use Interview Prep.')
        }
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            system: systemPrompt,
            messages: apiMessages,
            stream: true,
          }),
        })
        if (!response.ok) {
          const err = await response.json()
          throw new Error(err.error?.message || 'API error')
        }
        const reader = response.body.getReader()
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
                accumulated += parsed.delta.text
                setMessages(prev => prev.map((m, i) =>
                  i === prev.length - 1 ? { ...m, content: accumulated } : m
                ))
              }
            } catch {}
          }
        }
      }

      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, streaming: false } : m
      ))
    } catch (err) {
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1
          ? { ...m, content: `Error: ${err.message}`, streaming: false }
          : m
      ))
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function reset() {
    setMessages([])
    setInput('')
  }

  return (
    <>
    <div className="flex h-[calc(100vh-57px)]">
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-700/50 bg-surface-900 flex flex-col overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-700/50">
          <h2 className="text-sm font-semibold text-slate-300">Interview Prep</h2>
          <p className="text-xs text-slate-500 mt-1">{analysis.metadata.jobTitle} at {analysis.metadata.company}</p>
        </div>

        {/* API Key — hidden on localhost (uses Claude Code OAuth via backend) */}
        {IS_LOCAL ? (
          <div className="p-3 border-b border-slate-700/50">
            <span className="text-xs text-emerald-400">✓ Claude Code OAuth</span>
            <p className="text-xs text-slate-600 mt-0.5">Using your Claude Code session</p>
          </div>
        ) : (
          <div className="p-3 border-b border-slate-700/50">
            {!showKeyInput && apiKey ? (
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400">API key set</span>
                <button onClick={() => setShowKeyInput(true)} className="text-xs text-slate-500 hover:text-slate-300">change</button>
              </div>
            ) : (
              <div>
                <p className="text-xs text-slate-500 mb-1.5">Anthropic API key (stored locally)</p>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => saveApiKey(e.target.value)}
                  onBlur={() => apiKey && setShowKeyInput(false)}
                  placeholder="sk-ant-..."
                  className="w-full bg-surface-800 border border-slate-600 rounded px-2 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>
        )}

        {/* Starters */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {/* Question Cue Cards launcher */}
          <button
            onClick={() => setShowCueCards(true)}
            className="w-full text-left px-3 py-2.5 mb-3 rounded-lg text-xs font-medium text-slate-200 bg-surface-800 hover:bg-surface-700 border border-slate-700/50 hover:border-indigo-500/40 transition-colors flex items-center gap-2"
          >
            <StickyNote className="w-4 h-4 text-indigo-400 shrink-0" />
            Question Cue Cards
            {pins.length > 0 && (
              <span className="ml-auto text-[10px] text-indigo-200 bg-indigo-500/20 rounded-full px-1.5 py-0.5 shrink-0">{pins.length} 📌</span>
            )}
          </button>

          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-1">Quick Start</p>
          {STARTER_PROMPTS.map(s => (
            <button
              key={s.label}
              onClick={() => sendMessage(s.prompt)}
              disabled={loading}
              className="w-full text-left px-3 py-2.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-surface-800 transition-colors flex items-center gap-2 group"
            >
              <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 shrink-0" />
              {s.label}
            </button>
          ))}
        </div>

        <div className="p-3 border-t border-slate-700/50">
          <button onClick={reset} className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors py-2">
            <RefreshCw className="w-3.5 h-3.5" /> New Session
          </button>
        </div>
      </aside>

      {/* Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        {messages.length === 0 ? (
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-6 py-10 flex flex-col items-center gap-10">
              {/* Questions for the interviewer — note-card carousel */}
              <QuestionsCarousel
                questions={questions}
                loading={questionsLoading}
                error={questionsError}
                onRegenerate={generateQuestions}
                onRefine={refineWithCoach}
                canGenerate={IS_LOCAL || !!apiKey}
                pins={pins}
                onTogglePin={togglePin}
              />

              {/* Mock interview entry */}
              <div className="w-full max-w-md flex flex-col items-center gap-4 border-t border-slate-700/40 pt-8">
                <div className="text-center">
                  <h3 className="text-base font-semibold text-slate-300">Or run a mock interview</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    The coach has full context of the job description and your resume. Pick a starter or type below.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  {STARTER_PROMPTS.slice(0, 4).map(s => (
                    <button
                      key={s.label}
                      onClick={() => sendMessage(s.prompt)}
                      className="text-left px-4 py-3 rounded-xl bg-surface-800 border border-slate-700/50 hover:border-indigo-500/50 text-sm text-slate-400 hover:text-slate-200 transition-all"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
            {messages.map((msg, i) => (
              <Message key={i} msg={msg} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}

        {/* Input */}
        <div className="border-t border-slate-700/50 p-4">
          <div className="flex items-end gap-3 bg-surface-800 border border-slate-700 rounded-xl px-4 py-3 focus-within:border-indigo-500 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(input)
                }
              }}
              placeholder="Type your answer or question... (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="flex-1 bg-transparent text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none resize-none"
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-2 text-center">
            Your API key is stored locally and sent directly to Anthropic — never to any other server.
          </p>
        </div>
      </div>
    </div>

    {showCueCards && (
      <FullscreenCueCards
        questions={questions}
        pins={pins}
        onTogglePin={togglePin}
        onClose={() => setShowCueCards(false)}
        loading={questionsLoading}
        onRegenerate={generateQuestions}
      />
    )}
    </>
  )
}
