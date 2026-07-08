import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { Send, RefreshCw, ChevronRight, ChevronLeft, Copy, Check, Sparkles, HelpCircle, Pin, StickyNote, X, Mic, Video, GraduationCap, TrendingUp } from 'lucide-react'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { chat, interviewQuestions, anticipatedQuestions, interviewSystemPrompt, QuotaError } from '../lib/api.js'
import { useSettings } from '../settings.jsx'
import { getProvider } from '../lib/providers/index.js'
import { useDictation, sttSupported } from '../hooks/useSpeech.js'
import { useLang } from '../i18n.jsx'
import { track } from '../lib/analytics.js'
import InterviewMode from './InterviewMode.jsx'
import InterviewRolodex from './InterviewRolodex.jsx'
import Upskilling, { scoreBand } from './Upskilling.jsx'
import { overallScore as liveScore } from '../lib/score.js'
import PrepPackage, { PrepPackageCard } from './PrepPackage.jsx'
import HotSeat from './HotSeat.jsx'
import { loadInterviews } from '../lib/interviews.js'
import {
  themeFor, cueEyebrow, sortByCategory,
  loadPins, savePins, loadCachedQuestions, cacheQuestions,
} from '../lib/cueCards.js'
import { loadHsQuestions, cacheHsQuestions, loadHsPins, saveHsPins } from '../lib/hotSeat.js'

// Shared surface/ink styles so the warm theme tokens drive this view in BOTH
// light and dark mode. (It previously used a fixed cool/navy palette —
// bg-surface-*, border-slate-*, text-slate-*, indigo-* — which left the whole
// view as dark panels dropped into the light theme.)
const SURFACE = { background: 'var(--bg-card)', borderColor: 'var(--border-card)' }
const INSET = { background: 'var(--bg-input)', borderColor: 'var(--border-card)' }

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
        <RefreshCw className="w-6 h-6 animate-spin mx-auto" style={{ color: 'var(--accent)' }} />
        <p className="text-sm mt-3" style={{ color: 'var(--text-secondary)' }}>{t('Preparing questions tailored to this role…')}</p>
      </div>
    )
  }
  if (!total) {
    return (
      <div className="w-full max-w-xl text-center py-12">
        {error
          ? <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
          : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{canGenerate ? t('No questions yet.') : t('Add your API key in the sidebar to generate questions.')}</p>}
        {canGenerate && (
          <button onClick={onRegenerate} className="mt-3 text-xs inline-flex items-center gap-1.5 hover:opacity-80" style={{ color: 'var(--accent)' }}>
            <Sparkles className="w-3.5 h-3.5" /> {error ? t('Try again') : t('Generate questions')}
          </button>
        )}
      </div>
    )
  }

  const q = ordered[index]
  const theme = themeFor(q)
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
          <HelpCircle className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <h3 style={{ fontFamily: 'Caveat, cursive', fontSize: '24px', fontWeight: 700, letterSpacing: '0.02em', color: 'var(--text-primary)' }}>
            {t('Questions for the Interviewer')}
          </h3>
        </div>
        <button onClick={onRegenerate} disabled={loading} title={t('Regenerate')} className="disabled:opacity-40 transition-colors flex items-center gap-1.5 text-xs hover:opacity-80" style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> {t('Regenerate')}
        </button>
      </div>

      {/* Card with flanking arrows */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button onClick={() => go(-1)} aria-label="Previous question"
          className="shrink-0 w-9 h-9 rounded-full border flex items-center justify-center transition-all hover:opacity-80"
          style={{ ...INSET, color: 'var(--text-secondary)' }}>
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
            {/* Generous padded hit area (~44px) so a near-miss still pins —
                top-0 right-0 + padding keeps the icon visually at top-3 right-3. */}
            {onTogglePin && (
              <button
                onClick={() => onTogglePin(q.question)}
                title={pinned ? 'Unpin from cue cards' : 'Pin to cue cards'}
                aria-label={pinned ? 'Unpin question' : 'Pin question'}
                className="absolute top-0 right-0 p-3 transition-transform hover:scale-110"
                style={{ color: theme.inkMed }}
              >
                <Pin className="w-5 h-5" style={{ fill: pinned ? 'currentColor' : 'none', opacity: pinned ? 1 : 0.4, transform: pinned ? 'rotate(0deg)' : 'rotate(20deg)' }} />
              </button>
            )}
            <div className="px-6 pt-5 pb-5">
              <span className="inline-block text-xs font-bold uppercase mb-3 opacity-60" style={{ color: theme.inkMed, letterSpacing: '0.12em', paddingRight: '24px' }}>
                {cueEyebrow(q, t)}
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
          className="shrink-0 w-9 h-9 rounded-full border flex items-center justify-center transition-all hover:opacity-80"
          style={{ ...INSET, color: 'var(--text-secondary)' }}>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Counter + dots */}
      <div className="flex flex-col items-center gap-2 mt-5">
        <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-xs">
          {ordered.map((_, i) => (
            <button key={i} onClick={() => { setIndex(i); setCopied(false) }} aria-label={`Go to question ${i + 1}`}
              className="rounded-full transition-all"
              style={{ width: i === index ? '18px' : '7px', height: '7px', backgroundColor: i === index ? 'var(--accent)' : 'var(--track)' }} />
          ))}
        </div>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{index + 1} / {total} · {t('use ← → to browse')}</span>
      </div>
    </div>
  )
}

function FullscreenCueCards({ questions, pins, onTogglePin, onClose, loading, onRegenerate }) {
  const { t } = useLang()
  const ordered = useMemo(() => [...(questions || [])].sort(sortByCategory), [questions])
  // Source pins by text so a pin that no longer matches any live question (e.g.
  // orphaned by an earlier regenerate) still renders a card — and stays
  // removable via its pin button — instead of vanishing while the count lingers.
  const pinnedList = useMemo(() => {
    const byText = new Map(ordered.map(q => [q.question, q]))
    return pins
      .map(text => byText.get(text) || { question: text, category: 'Strengths' })
      .sort(sortByCategory)
  }, [ordered, pins])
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
        className="px-3 py-1 rounded-md transition-colors"
        style={active
          ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
          : { color: 'var(--text-secondary)' }}
      >
        {children}
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-sm flex flex-col" style={{ background: 'color-mix(in srgb, var(--bg-page) 95%, transparent)' }}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b shrink-0" style={{ borderColor: 'var(--border-card)' }}>
        <div className="flex items-center gap-2">
          <StickyNote className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700, letterSpacing: '0.02em', color: 'var(--text-primary)' }}>
            {t('Question Cue Cards')}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border p-0.5 text-xs font-medium" style={INSET}>
            <FilterBtn id="all">{t('All')} {ordered.length}</FilterBtn>
            <FilterBtn id="pinned">📌 {t('Pinned')} {pinnedList.length}</FilterBtn>
          </div>
          <button onClick={onClose} aria-label={t('Close cue cards')} title={t('Close (Esc)')}
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-all hover:opacity-80"
            style={{ ...INSET, color: 'var(--text-secondary)' }}>
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {shown.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6">
            {filter === 'pinned' ? (
              <p className="text-sm max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                {t('No pinned questions yet. Tap the pin on any cue card to save your favorites here for quick reference during the interview.')}
              </p>
            ) : loading ? (
              <>
                <RefreshCw className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t('Generating questions…')}</p>
              </>
            ) : (
              <>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t('No questions yet.')}</p>
                {onRegenerate && (
                  <button onClick={onRegenerate} className="text-xs inline-flex items-center gap-1.5 hover:opacity-80" style={{ color: 'var(--accent)' }}>
                    <Sparkles className="w-3.5 h-3.5" /> {t('Generate questions')}
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
            {shown.map((q, i) => {
              const theme = themeFor(q)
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
                    className="absolute top-0 right-0 p-2.5 transition-transform hover:scale-110"
                    style={{ color: theme.inkMed }}
                  >
                    <Pin className="w-4 h-4" style={{ fill: pinned ? 'currentColor' : 'none', opacity: pinned ? 1 : 0.4, transform: pinned ? 'rotate(0deg)' : 'rotate(20deg)' }} />
                  </button>
                  <div className="px-5 pt-4 pb-5">
                    <span className="inline-block text-[11px] font-bold uppercase mb-2 opacity-60" style={{ color: theme.inkMed, letterSpacing: '0.1em', paddingRight: '22px' }}>
                      {cueEyebrow(q, t)}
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
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
        style={isUser
          ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
          : { background: 'var(--bg-input)', color: 'var(--text-secondary)' }}
      >
        {isUser ? 'Me' : 'AI'}
      </div>
      <div
        className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed border ${isUser ? 'rounded-tr-sm' : 'rounded-tl-sm'} ${msg.streaming ? 'typing-cursor' : ''}`}
        style={isUser
          ? { background: 'var(--accent)', color: 'var(--accent-contrast)', borderColor: 'transparent' }
          : { background: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--border-card)' }}
      >
        <div className="prose-chat whitespace-pre-wrap">{msg.content}</div>
      </div>
    </div>
  )
}

export default function InterviewPrepView({ analysis, isSample, onOpenSettings, onUpdate, openIntent, onIntentConsumed, onStartNew }) {
  const { t } = useLang()
  const { provider, hasKey } = useSettings()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  // Single in-content panel (mutually exclusive) — switching unmounts Live Interview
  // Mode so it releases its camera/mic when you leave it.
  const [panel, setPanel] = useState(null) // null | 'interview' | 'upskilling'
  const [showRolodex, setShowRolodex] = useState(false)
  // Band off the LIVE score (same number the gauge shows) — the stored
  // metadata score can drift after per-card adjustments.
  const band = scoreBand(liveScore(analysis) ?? analysis.metadata?.overallScore)

  // Honor a request from the Analysis tab to jump straight into upskilling.
  useEffect(() => {
    if (openIntent === 'upskilling' && band !== 'expert') setPanel('upskilling')
    if (openIntent) onIntentConsumed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openIntent])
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
  const [showPrep, setShowPrep] = useState(false)
  // Regenerate guard: when the candidate has pinned cards, confirm whether to
  // carry them into the fresh set or replace everything (pins are saved by
  // question text, so a blind regenerate would orphan them).
  const [confirmRegen, setConfirmRegen] = useState(false)

  // ── "Are you ready for this?" — questions the candidate should ANSWER ──
  const [hsQuestions, setHsQuestions] = useState(() => loadHsQuestions(analysis.id))
  const [hsLoading, setHsLoading] = useState(false)
  const [hsError, setHsError] = useState('')
  const [hsPins, setHsPins] = useState(() => loadHsPins(analysis.id))
  const [showHotSeat, setShowHotSeat] = useState(false)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load cached questions + pins when switching analyses; auto-generate ONLY
  // when there's no cache at all. Any cached set is kept as-is — generated
  // questions persist across navigation and role-switching until the user
  // explicitly hits Regenerate (topicOf() tolerates older schemas).
  useEffect(() => {
    const cached = loadCachedQuestions(analysis.id)
    setQuestions(cached)
    setQuestionsError('')
    setPins(loadPins(analysis.id))
    setShowCueCards(false)
    if (!cached?.length && canCall) generateQuestions({ keepPins: true })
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

  // Route every "Regenerate" click through here: if there are pins, ask first.
  function requestRegenerate() {
    if (questionsLoading) return
    if (pins.length > 0) setConfirmRegen(true)
    else generateQuestions()
  }

  async function generateQuestions({ keepPins = false } = {}) {
    setConfirmRegen(false)
    setQuestionsLoading(true)
    setQuestionsError('')
    try {
      const list = await interviewQuestions(analysis)
      let next = list
      if (keepPins && pins.length) {
        // Carry over the pinned question objects that the new set doesn't
        // already cover, so pinned cards keep their color and stay removable.
        const newText = new Set(list.map(q => q.question))
        const carried = (questions || []).filter(q => pins.includes(q.question) && !newText.has(q.question))
        next = [...carried, ...list]
      } else if (!keepPins && pins.length) {
        // "Replace all" — drop the now-stale pins.
        setPins([])
        savePins(analysis.id, [])
      }
      setQuestions(next)
      cacheQuestions(analysis.id, next)
    } catch (err) {
      setQuestionsError(err.message)
    } finally {
      setQuestionsLoading(false)
    }
  }

  function refineWithCoach(q) {
    sendMessage(`At the end of my interview I'm planning to ask the interviewer: "${q}"\n\nHelp me sharpen it — is it well-targeted for this role, and suggest a stronger or more specific phrasing if useful.`)
  }

  // ── Hot Seat: load cached on analysis switch, generate lazily on first open. ──
  useEffect(() => {
    setHsQuestions(loadHsQuestions(analysis.id))
    setHsPins(loadHsPins(analysis.id))
    setShowHotSeat(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis.id])

  async function generateHotSeat() {
    setHsLoading(true)
    setHsError('')
    try {
      const list = await anticipatedQuestions(analysis)
      setHsQuestions(list)
      cacheHsQuestions(analysis.id, list)
    } catch (err) {
      // Surface the failure on the stage — a silent catch left users staring
      // at "No questions yet." with no idea the generation had failed.
      setHsError(err.message)
    } finally {
      setHsLoading(false)
    }
  }

  function openHotSeat() {
    setShowHotSeat(true)
    if (!hsQuestions && !hsLoading && canCall) generateHotSeat()
  }

  function hsTogglePin(questionText) {
    setHsPins(prev => {
      const next = prev.includes(questionText) ? prev.filter(p => p !== questionText) : [...prev, questionText]
      saveHsPins(analysis.id, next)
      return next
    })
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

  return (
    <>
    {/* Stacks on mobile (sidebar on top, chat below) so the chat isn't crushed
        into a sliver; side-by-side from sm up. */}
    <div className="flex flex-col sm:flex-row sm:h-[calc(100vh-57px)]">
      {/* Sidebar */}
      <aside
        className="w-full sm:w-72 flex flex-col sm:overflow-hidden shrink-0 border-b sm:border-b-0 sm:border-r"
        style={SURFACE}
      >
        <div className="p-4 border-b" style={{ borderColor: 'var(--border-card)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{t('Interview Prep')}</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{analysis.metadata.jobTitle} {t('at')} {analysis.metadata.company}</p>
        </div>


        {/* Launchers + starters */}
        <div className="flex-1 sm:overflow-y-auto p-3 space-y-1">
          {/* Question Cue Cards launcher */}
          <button
            onClick={() => setShowCueCards(true)}
            data-tour="cue-cards"
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-medium border transition-all hover:opacity-90 flex items-center gap-2"
            style={{ ...INSET, color: 'var(--text-primary)' }}
          >
            <StickyNote className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            {t('Question Cue Cards')}
            {pins.length > 0 && (
              <span className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 shrink-0" style={{ background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--accent)' }}>{pins.length} 📌</span>
            )}
          </button>

          {/* "Are you ready for this?" — the mirror of cue cards: questions the
              candidate should be ready to ANSWER. Opens the dark Hot Seat stage. */}
          <button
            onClick={openHotSeat}
            data-tour="hot-seat"
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-medium border transition-all hover:opacity-90 flex items-center gap-2"
            style={{ ...INSET, color: 'var(--text-primary)' }}
          >
            <Mic className="w-4 h-4 shrink-0" style={{ color: '#7c3aed' }} />
            {t('Are you ready for this?')}
            {hsPins.length > 0 && (
              <span className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 shrink-0" style={{ background: 'color-mix(in srgb, #7c3aed 20%, transparent)', color: '#7c3aed' }}>{hsPins.length} 📌</span>
            )}
          </button>

          {/* Live Interview Mode — styled like its sibling launchers; the accent
              fill now marks the ACTIVE state only (it used to be always-filled,
              which read as permanently selected). 🗂 opens the pinned rolodex. */}
          <button
            onClick={() => { track('interview_started'); setPanel('interview') }}
            disabled={!canCall}
            data-tour="interview-mode"
            className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 hover:opacity-90"
            style={panel === 'interview'
              ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
              : { ...INSET, color: 'var(--text-primary)' }}
          >
            <Video className="w-4 h-4 shrink-0" style={panel === 'interview' ? undefined : { color: 'var(--accent)' }} />
            {t('Live Interview Mode')}
            {interviewCount > 0 && (
              <span
                role="button"
                title={t('Browse your pinned interviews')}
                onClick={e => { e.stopPropagation(); setShowRolodex(true) }}
                className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 shrink-0 cursor-pointer transition-colors"
                style={panel === 'interview'
                  ? { background: 'color-mix(in srgb, var(--accent-contrast) 25%, transparent)' }
                  : { background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--accent)' }}
              >{interviewCount} 🗂</span>
            )}
          </button>

          {/* Upskilling / Growth Opportunity — semantic color keyed to the match
              score (mirrors the Analysis CTA): green = growth, amber = needs work,
              emerald Expert badge for 90%+ matches (opens a "you're ready" page). */}
          {band === 'expert' ? (
            <button
              onClick={() => setPanel('upskilling')}
              data-tour="upskilling"
              title={t('You’re an expert match for this role — no upskilling needed.')}
              className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold border transition-all hover:opacity-90 flex items-center gap-2"
              style={{ ...INSET, color: 'var(--text-primary)' }}
            >
              <GraduationCap className="w-4 h-4 shrink-0" style={{ color: '#059669' }} />
              {t('Upskilling')}
              <span className="ml-auto text-[9px] uppercase tracking-wider text-emerald-500">{t('Expert')}</span>
            </button>
          ) : (() => {
            const growth = band === 'growth'
            const accent = growth ? '#059669' : '#d97706'
            return (
              <button
                onClick={() => setPanel('upskilling')}
                data-tour="upskilling"
                className="w-full text-left px-3 py-2.5 mb-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 hover:opacity-90"
                style={{ background: `${accent}1f`, border: `1px solid ${accent}55`, color: accent }}
              >
                {growth ? <TrendingUp className="w-4 h-4 shrink-0" /> : <GraduationCap className="w-4 h-4 shrink-0" />}
                {growth ? t('Growth Opportunity') : t('Upskilling')}
              </button>
            )
          })()}

        </div>
      </aside>

      {/* Chat / Live Interview (rendered in-place to keep the site chrome) */}
      <div className="flex-1 flex flex-col min-w-0 relative min-h-[70vh] sm:min-h-0">
        {panel === 'interview' ? (
          <InterviewMode analysis={analysis} onClose={() => setPanel(null)} />
        ) : panel === 'upskilling' ? (
          <Upskilling analysis={analysis} onClose={() => setPanel(null)} onOpenSettings={onOpenSettings} />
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
                onRegenerate={requestRegenerate}
                onRefine={refineWithCoach}
                canGenerate={canCall}
                pins={pins}
                onTogglePin={togglePin}
              />

              {/* Interview Prep Package — manila "special delivery" envelope */}
              <div className="w-full flex flex-col items-center gap-3 border-t pt-8" style={{ borderColor: 'var(--border-card)' }}>
                <PrepPackageCard onOpen={() => setShowPrep(true)} />
              </div>

              {/* Mock interview entry */}
              <div className="w-full max-w-md flex flex-col items-center gap-4 border-t pt-8" style={{ borderColor: 'var(--border-card)' }}>
                <div className="text-center">
                  <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>{t('Or run a mock interview')}</h3>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {t('The coach has full context of the job description and your resume. Pick a starter or type below.')}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    onClick={() => sendMessage(STARTER_PROMPTS[0].prompt)}
                    className="text-left px-4 py-3 rounded-xl border text-sm transition-all hover:opacity-90"
                    style={{ ...INSET, color: 'var(--text-secondary)' }}
                  >
                    {t('Full Mock Interview')}
                  </button>
                  {/* The Hot Seat launcher — a deliberately distinct (violet) chip:
                      not a chat starter, it opens the "Are you ready for this?" stage. */}
                  <button
                    onClick={openHotSeat}
                    className="flex items-center gap-1.5 px-4 py-3 rounded-xl border text-sm font-medium transition-all hover:opacity-90"
                    style={{ background: 'color-mix(in srgb, #7c3aed 9%, transparent)', borderColor: '#7c3aed59', color: '#7c3aed' }}
                  >
                    <Mic className="w-4 h-4 shrink-0" /> {t('Are you ready for this?')}
                  </button>
                  {[STARTER_PROMPTS[2], STARTER_PROMPTS[3]].map(s => (
                    <button
                      key={s.label}
                      onClick={() => sendMessage(s.prompt)}
                      className="text-left px-4 py-3 rounded-xl border text-sm transition-all hover:opacity-90"
                      style={{ ...INSET, color: 'var(--text-secondary)' }}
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
        <div className="border-t p-4" style={{ borderColor: 'var(--border-card)' }}>
          <div className="flex items-end gap-3 border rounded-xl px-4 py-3 transition-colors focus-within:border-[var(--accent)]" style={INSET}>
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
              className="flex-1 bg-transparent text-sm focus:outline-none resize-none"
              style={{ color: 'var(--text-primary)' }}
            />
            {sttSupported && (
              <button
                onClick={dictation.toggle}
                title={dictation.listening ? t('Stop dictation') : t('Dictate your answer')}
                className="p-2 rounded-lg transition-colors shrink-0"
                style={dictation.listening
                  ? { background: '#e11d48', color: '#fff' }
                  : { background: 'var(--bg-card)', color: 'var(--text-secondary)' }}
              >
                <Mic className={`w-4 h-4 ${dictation.listening ? 'animate-pulse' : ''}`} />
              </button>
            )}
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="disabled:opacity-40 disabled:cursor-not-allowed p-2 rounded-lg transition-colors shrink-0 hover:opacity-90"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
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
        onRegenerate={requestRegenerate}
      />
    )}

    {showHotSeat && (
      <HotSeat
        questions={hsQuestions}
        pins={hsPins}
        onTogglePin={hsTogglePin}
        onClose={() => setShowHotSeat(false)}
        loading={hsLoading}
        error={hsError}
        onRegenerate={generateHotSeat}
        canGenerate={canCall}
      />
    )}

    {showRolodex && <InterviewRolodex onClose={() => setShowRolodex(false)} />}

    {showPrep && <PrepPackage analysis={analysis} onClose={() => setShowPrep(false)} onOpenSettings={onOpenSettings} onSave={onUpdate} />}

    {confirmRegen && (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.45)' }} onClick={() => setConfirmRegen(false)}>
        <div
          className="w-full max-w-sm rounded-2xl border p-6 shadow-xl"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border-card)' }}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 mb-2">
            <Pin className="w-5 h-5" style={{ color: 'var(--accent)', fill: 'currentColor' }} />
            <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              {t('Keep your pinned cards?')}
            </h3>
          </div>
          <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--text-secondary)' }}>
            {t('Regenerating writes a fresh set of questions. You have')} {pins.length} {pins.length === 1
              ? t('pinned card on your board — keep it, or replace everything?')
              : t('pinned cards on your board — keep them, or replace everything?')}
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => generateQuestions({ keepPins: true })}
              className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              {t('Keep pinned cards')}
            </button>
            <button
              onClick={() => generateQuestions({ keepPins: false })}
              className="w-full py-2.5 rounded-lg text-sm font-medium border transition-all hover:opacity-90"
              style={{ ...INSET, color: 'var(--text-secondary)' }}
            >
              {t('Replace all')}
            </button>
            <button
              onClick={() => setConfirmRegen(false)}
              className="w-full py-2 text-xs transition-colors hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('Cancel')}
            </button>
          </div>
        </div>
      </div>
    )}

    </>
  )
}
