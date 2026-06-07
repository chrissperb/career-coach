import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { Send, RefreshCw, ChevronRight, ChevronLeft, Copy, Check, Sparkles, HelpCircle, Pin, StickyNote, X, Mic, Video, FileText, Globe, Users } from 'lucide-react'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { chat, interviewQuestions, interviewSystemPrompt, QuotaError } from '../lib/api.js'
import { useSettings } from '../settings.jsx'
import { getProvider } from '../lib/providers/index.js'
import { useDictation, sttSupported } from '../hooks/useSpeech.js'
import { useLang } from '../i18n.jsx'
import InterviewMode from './InterviewMode.jsx'
import ResumeBuilder from './ResumeBuilder.jsx'
import WebsiteBuilder from './WebsiteBuilder.jsx'
import RecruiterMode from './RecruiterMode.jsx'
import InterviewRolodex from './InterviewRolodex.jsx'
import { loadInterviews } from '../lib/interviews.js'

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

const STARTER_PROMPTS = [
  { label: 'Full Mock Interview', prompt: 'Let\'s do a full mock interview for this role. Start by asking me your first question.' },
  { label: 'Tell Me About Yourself', prompt: 'Start with "Tell me about yourself" and coach me on how to best position my background for this role.' },
  { label: 'Why This Role?', prompt: 'Ask me why I want this specific role and help me craft a compelling, authentic answer.' },
  { label: 'Behavioral (STAR)', prompt: 'Ask me behavioral questions based on the key responsibilities of this role and coach me to answer in STAR format.' },
  { label: 'Play to My Strengths', prompt: 'Focus on the areas where I\'m the strongest match for this role and help me make those stories land.' },
  { label: 'Address a Gap', prompt: 'Help me prepare for questions about the areas where I\'m a weaker match, and how to address them honestly and confidently.' },
  { label: 'Leadership & Influence', prompt: 'Ask me about leadership, stakeholder management, and times I influenced without authority.' },
  { label: 'Salary & Closing', prompt: 'Help me practice salary expectations and a strong closing — including the questions I should ask at the end.' },
]

// Post-it paper themes per question category (fixed light "sticky note" colors)
const QUESTION_THEMES = {
  'Success & Impact':   { bg: '#fefce8', strip: '#fbbf24', inkMed: '#78350f', inkLight: '#92400e', divider: '#fde68a' },
  'Role & Environment': { bg: '#f0fdf4', strip: '#4ade80', inkMed: '#166534', inkLight: '#14532d', divider: '#bbf7d0' },
  'Team & Culture':     { bg: '#fdf4ff', strip: '#c084fc', inkMed: '#581c87', inkLight: '#6b21a8', divider: '#e9d5ff' },
  'Role-Specific':      { bg: '#eff6ff', strip: '#60a5fa', inkMed: '#1e3a8a', inkLight: '#1e40af', divider: '#bfdbfe' },
}
const DEFAULT_QUESTION_THEME = QUESTION_THEMES['Success & Impact']

function QuestionsCarousel({ questions, loading, error, onRegenerate, onRefine, canGenerate, pins, onTogglePin }) {
  const { t } = useLang()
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
        <p className="text-sm text-slate-500 mt-3">{t('Preparing questions tailored to this role…')}</p>
      </div>
    )
  }
  if (!total) {
    return (
      <div className="w-full max-w-xl text-center py-12">
        {error
          ? <p className="text-sm text-rose-400/80">{error}</p>
          : <p className="text-sm text-slate-500">{canGenerate ? t('No questions yet.') : t('Add your API key in the sidebar to generate questions.')}</p>}
        {canGenerate && (
          <button onClick={onRegenerate} className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> {error ? t('Try again') : t('Generate questions')}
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
            {t('Questions for the Interviewer')}
          </h3>
        </div>
        <button onClick={onRegenerate} disabled={loading} title={t('Regenerate')} className="text-slate-500 hover:text-indigo-400 disabled:opacity-40 transition-colors flex items-center gap-1.5 text-xs">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> {t('Regenerate')}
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
                {t(q.category)}
              </span>
              <p className="leading-snug" style={{ color: theme.inkMed, fontFamily: 'Caveat, cursive', fontSize: '27px', fontWeight: 600 }}>
                {q.question}
              </p>
              {q.why && (
                <div style={{ borderTop: `1px dashed ${theme.divider}`, marginTop: '16px', paddingTop: '12px' }}>
                  <span className="block mb-1 opacity-60" style={{ fontFamily: 'Caveat, cursive', fontSize: '15px', fontWeight: 600, color: theme.inkMed }}>
                    ✎ {t('why ask this')}
                  </span>
                  <p className="opacity-80" style={{ color: theme.inkLight, fontSize: '13px', lineHeight: 1.5 }}>{q.why}</p>
                </div>
              )}
              <div className="flex items-center gap-5 mt-5">
                <button onClick={copyQ} className="flex items-center gap-1.5 text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity" style={{ color: theme.inkMed }}>
                  {copied ? <><Check className="w-3.5 h-3.5" /> {t('Copied')}</> : <><Copy className="w-3.5 h-3.5" /> {t('Copy')}</>}
                </button>
                <button onClick={() => onRefine(q.question)} className="flex items-center gap-1.5 text-xs font-semibold opacity-70 hover:opacity-100 transition-opacity" style={{ color: theme.inkMed }}>
                  <Sparkles className="w-3.5 h-3.5" /> {t('Refine with coach')}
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
        <span className="text-xs text-slate-500">{index + 1} / {total} · {t('use ← → to browse')}</span>
      </div>
    </div>
  )
}

function FullscreenCueCards({ questions, pins, onTogglePin, onClose, loading, onRegenerate }) {
  const { t } = useLang()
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
            {t('Question Cue Cards')}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg bg-surface-800 border border-slate-700/50 p-0.5 text-xs font-medium">
            <FilterBtn id="all">{t('All')} {ordered.length}</FilterBtn>
            <FilterBtn id="pinned">📌 {t('Pinned')} {pinnedList.length}</FilterBtn>
          </div>
          <button onClick={onClose} aria-label={t('Close cue cards')} title={t('Close (Esc)')}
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
                {t('No pinned questions yet. Tap the pin on any cue card to save your favorites here for quick reference during the interview.')}
              </p>
            ) : loading ? (
              <>
                <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-sm text-slate-500">{t('Generating questions…')}</p>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-400">{t('No questions yet.')}</p>
                {onRegenerate && (
                  <button onClick={onRegenerate} className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> {t('Generate questions')}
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

export default function InterviewPrepView({ analysis, isSample, onOpenSettings, proAction, analyses = [], onRecruiterPick }) {
  const { t } = useLang()
  const { provider, hasKey } = useSettings()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showInterviewMode, setShowInterviewMode] = useState(false)
  const [showResumeBuilder, setShowResumeBuilder] = useState(false)
  const [showWebsite, setShowWebsite] = useState(false)
  const [showRecruiter, setShowRecruiter] = useState(false)
  const [showRolodex, setShowRolodex] = useState(false)
  const gate = proAction || ((fn) => fn())
  const interviewCount = loadInterviews().length
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  // Voice dictation into the answer box.
  const dictation = useDictation({
    onResult: text => setInput(prev => (prev ? prev.trimEnd() + ' ' : '') + text.trim()),
  })

  // Can we reach a backend at all? (dev OAuth, the user's own key, or the free trial)
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL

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
    if (!cached && canCall) generateQuestions()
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
      const list = await interviewQuestions(analysis)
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

  async function sendMessage(userContent) {
    if (!userContent.trim()) return

    const userMsg = { role: 'user', content: userContent }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true }])

    try {
      await chat({
        messages: newMessages,
        systemPrompt: interviewSystemPrompt(analysis),
        onChunk: text => setMessages(prev => prev.map((m, i) =>
          i === prev.length - 1 ? { ...m, content: text } : m
        )),
      })
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, streaming: false } : m
      ))
    } catch (err) {
      const msg = err instanceof QuotaError
        ? `${err.message} Add your own Anthropic API key in the sidebar for unlimited practice.`
        : `Error: ${err.message}`
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, content: msg, streaming: false } : m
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
          <h2 className="text-sm font-semibold text-slate-300">{t('Interview Prep')}</h2>
          <p className="text-xs text-slate-500 mt-1">{analysis.metadata.jobTitle} {t('at')} {analysis.metadata.company}</p>
        </div>

        {/* Model status — full key management lives in Settings */}
        {IS_LOCAL ? (
          <div className="p-3 border-b border-slate-700/50">
            <span className="text-xs text-emerald-400">✓ Claude Code OAuth</span>
            <p className="text-xs text-slate-600 mt-0.5">{t('Using your Claude Code session')}</p>
          </div>
        ) : (
          <button onClick={onOpenSettings} className="w-full text-left p-3 border-b border-slate-700/50 hover:bg-surface-800 transition-colors">
            {hasKey ? (
              <span className="text-xs text-emerald-400">{t('Using {provider} · your key', { provider: getProvider(provider).label })}</span>
            ) : (
              <span className="text-xs text-indigo-300">{t('✦ Free tier active')}</span>
            )}
            <span className="block text-xs text-slate-500 mt-0.5">{t('Tap to change provider or key')}</span>
          </button>
        )}

        {/* Starters */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {/* Question Cue Cards launcher */}
          <button
            onClick={() => setShowCueCards(true)}
            data-tour="cue-cards"
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-medium text-slate-200 bg-surface-800 hover:bg-surface-700 border border-slate-700/50 hover:border-indigo-500/40 transition-colors flex items-center gap-2"
          >
            <StickyNote className="w-4 h-4 text-indigo-400 shrink-0" />
            {t('Question Cue Cards')}
            {pins.length > 0 && (
              <span className="ml-auto text-[10px] text-indigo-200 bg-indigo-500/20 rounded-full px-1.5 py-0.5 shrink-0">{pins.length} 📌</span>
            )}
          </button>

          {/* Live Interview Mode launcher */}
          <button
            onClick={() => setShowInterviewMode(true)}
            disabled={!canCall}
            data-tour="interview-mode"
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm"
          >
            <Video className="w-4 h-4 shrink-0" />
            {t('Live Interview Mode')}
          </button>

          {/* Résumé Builder launcher (Pro) */}
          <button
            onClick={() => gate(() => setShowResumeBuilder(true))}
            disabled={!canCall}
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm"
          >
            <FileText className="w-4 h-4 shrink-0" />
            {t('Resume Builder')}
            <span className="ml-auto text-[9px] uppercase tracking-wider bg-white/25 rounded px-1.5 py-0.5">Pro</span>
          </button>

          {/* Website Builder launcher (Pro) */}
          <button
            onClick={() => gate(() => setShowWebsite(true))}
            disabled={!canCall}
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-600 hover:to-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm"
          >
            <Globe className="w-4 h-4 shrink-0" />
            {t('Website Builder')}
            <span className="ml-auto text-[9px] uppercase tracking-wider bg-white/25 rounded px-1.5 py-0.5">Pro</span>
          </button>

          {/* Recruiter Mode launcher (Pro) */}
          <button
            onClick={() => gate(() => setShowRecruiter(true))}
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-800 to-blue-600 hover:from-blue-700 hover:to-blue-500 transition-all flex items-center gap-2 shadow-sm"
          >
            <Users className="w-4 h-4 shrink-0" />
            {t('Recruiter Mode')}
            <span className="ml-auto text-[9px] uppercase tracking-wider bg-white/25 rounded px-1.5 py-0.5">Pro</span>
          </button>

          {/* Interview Tracker launcher (free) */}
          <button
            onClick={() => setShowRolodex(true)}
            className="w-full text-left px-3 py-2.5 mb-3 rounded-lg text-xs font-medium text-slate-200 bg-surface-800 hover:bg-surface-700 border border-slate-700/50 hover:border-indigo-500/40 transition-colors flex items-center gap-2"
          >
            <Video className="w-4 h-4 text-indigo-400 shrink-0" />
            {t('Interview Tracker')}
            {interviewCount > 0 && <span className="ml-auto text-[10px] text-indigo-200 bg-indigo-500/20 rounded-full px-1.5 py-0.5 shrink-0">{interviewCount}</span>}
          </button>

          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-1 px-1">{t('Quick Start')}</p>
          {STARTER_PROMPTS.map(s => (
            <button
              key={s.label}
              onClick={() => sendMessage(s.prompt)}
              disabled={loading}
              className="w-full text-left px-3 py-2.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-surface-800 transition-colors flex items-center gap-2 group"
            >
              <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 shrink-0" />
              {t(s.label)}
            </button>
          ))}
        </div>

        <div className="p-3 border-t border-slate-700/50">
          <button onClick={reset} className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors py-2">
            <RefreshCw className="w-3.5 h-3.5" /> {t('New Session')}
          </button>
        </div>
      </aside>

      {/* Chat / Live Interview (rendered in-place to keep the site chrome) */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {showInterviewMode ? (
          <InterviewMode analysis={analysis} onClose={() => setShowInterviewMode(false)} />
        ) : showResumeBuilder ? (
          <ResumeBuilder analysis={analysis} onClose={() => setShowResumeBuilder(false)} onOpenSettings={onOpenSettings} />
        ) : showWebsite ? (
          <WebsiteBuilder analysis={analysis} onClose={() => setShowWebsite(false)} onOpenSettings={onOpenSettings} />
        ) : showRecruiter ? (
          <RecruiterMode analyses={analyses} onClose={() => setShowRecruiter(false)} onPick={(id, candidate) => { setShowRecruiter(false); onRecruiterPick?.(id, candidate) }} />
        ) : (
        <>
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
                canGenerate={canCall}
                pins={pins}
                onTogglePin={togglePin}
              />

              {/* Mock interview entry */}
              <div className="w-full max-w-md flex flex-col items-center gap-4 border-t border-slate-700/40 pt-8">
                <div className="text-center">
                  <h3 className="text-base font-semibold text-slate-300">{t('Or run a mock interview')}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    {t('The coach has full context of the job description and your resume. Pick a starter or type below.')}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  {STARTER_PROMPTS.slice(0, 4).map(s => (
                    <button
                      key={s.label}
                      onClick={() => sendMessage(s.prompt)}
                      className="text-left px-4 py-3 rounded-xl bg-surface-800 border border-slate-700/50 hover:border-indigo-500/50 text-sm text-slate-400 hover:text-slate-200 transition-all"
                    >
                      {t(s.label)}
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
              value={input + (dictation.listening && dictation.interim ? ` ${dictation.interim}` : '')}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(input)
                }
              }}
              placeholder={t('Type your answer or question... (Enter to send, Shift+Enter for new line)')}
              rows={2}
              className="flex-1 bg-transparent text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none resize-none"
            />
            {sttSupported && (
              <button
                onClick={dictation.toggle}
                title={dictation.listening ? t('Stop dictation') : t('Dictate your answer')}
                className={`p-2 rounded-lg transition-colors shrink-0 ${
                  dictation.listening
                    ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                    : 'bg-surface-700 hover:bg-surface-600 text-slate-300'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-2 text-center">
            {dictation.listening
              ? t('🎙 Listening… speak your answer, then press send.')
              : t('Tip: use the mic to dictate, or try Live Interview Mode for a realistic, on-camera practice run.')}
          </p>
        </div>
        </>
        )}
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

    {showRolodex && <InterviewRolodex onClose={() => setShowRolodex(false)} />}

    </>
  )
}
