import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Mic, MicOff, SkipForward, RotateCcw, Send, Video, VideoOff, Loader2, PhoneOff, Play, Gauge, Bookmark, BookmarkCheck, Volume2, VolumeX, Eye } from 'lucide-react'
import { chat, interviewSystemPrompt, QuotaError } from '../lib/api.js'
import { useDictation, useSpeaker, sttSupported } from '../hooks/useSpeech.js'
import { saveInterview, companyLogo } from '../lib/interviews.js'
import { nameFromLinkedIn, nameFromDomain } from '../lib/contacts.js'
import { useLang } from '../i18n.jsx'
import FounderAvatar, { founderFor } from './FounderAvatar.jsx'

// A small simulated panel — roles are generic so it fits any job.
const INTERVIEWERS = [
  { name: 'Alessia Faye', role: 'Hiring Manager', color: '#6366f1' },
  { name: 'Kennedy Moss', role: 'Team Lead', color: '#0ea5e9' },
  { name: 'Tadika', role: 'Panel Interviewer', color: '#10b981' },
]

const initials = name => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

function spokenSystemPrompt(analysis, founder) {
  return `${interviewSystemPrompt(analysis)}

IMPORTANT — SPOKEN INTERVIEW MODE:
This is a live, spoken mock interview being read aloud. Keep every turn short and natural to hear — at most 2-4 sentences. Ask exactly ONE question per turn. After the candidate answers, give one brief sentence of feedback, then ask your next question. Do not use bullet points, lists, or markdown — speak in flowing sentences only.${founder ? `

IN THE ROOM: ${founder.name}, the company's legendary founder, is sitting in on this panel, observing quietly. Now and then — not every turn — an interviewer may glance their way or invoke ${founder.name.split(' ')[0]}'s known standards to raise the stakes ("${founder.name.split(' ')[0]} would want to know…"). Keep it natural and rare; never break character or speak as them directly.` : ''}`
}

function Avatar({ person, active }) {
  const { t } = useLang()
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        {active && (
          <span
            className="absolute inset-0 rounded-full animate-ping"
            style={{ background: person.color, opacity: 0.35 }}
          />
        )}
        <div
          className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-2xl font-bold text-white transition-all"
          style={{
            background: `linear-gradient(135deg, ${person.color}, ${person.color}cc)`,
            boxShadow: active ? `0 0 0 3px ${person.color}, 0 8px 24px ${person.color}66` : '0 4px 12px rgba(0,0,0,0.3)',
          }}
        >
          {initials(person.name)}
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-slate-100 leading-tight">{person.name}</p>
        <p className="text-[11px] text-slate-400">{t(person.role)}</p>
      </div>
    </div>
  )
}

export default function InterviewMode({ analysis, onClose }) {
  const [phase, setPhase] = useState('setup') // setup | thinking | speaking | answering | ended
  const [messages, setMessages] = useState([])
  const [caption, setCaption] = useState('')        // current interviewer text
  const [answer, setAnswer] = useState('')          // candidate's captured answer
  const [activeSpeaker, setActiveSpeaker] = useState(0)
  const [camOn, setCamOn] = useState(true)
  const [camError, setCamError] = useState('')
  const [error, setError] = useState('')
  const [rate, setRate] = useState(1.25) // TTS playback speed
  const [muted, setMuted] = useState(false) // skip the voice entirely — read captions instead
  const [saved, setSaved] = useState(false)
  const startRef = useRef(null)
  const recIdRef = useRef(null) // one record per session — re-pinning updates it
  const mutedRef = useRef(false) // mirror for use inside the askTurn closure

  const SPEEDS = [1, 1.25, 1.5, 1.75]
  const cycleSpeed = () => setRate(r => SPEEDS[(SPEEDS.indexOf(r) + 1) % SPEEDS.length] ?? 1.25)

  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const { t } = useLang()
  const founder = founderFor(analysis.metadata?.company)
  const speaker = useSpeaker()
  const dictation = useDictation({
    onResult: text => setAnswer(prev => (prev ? prev.trimEnd() + ' ' : '') + text.trim()),
  })

  // ── Camera ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    async function initCam() {
      try {
        // Video only — the self-view never needs audio; dictation handles the mic
        // separately, so requesting audio here would needlessly hold the mic open.
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      } catch {
        setCamError(t('Camera/mic unavailable — you can still practice with on-screen text.'))
      }
    }
    initCam()
    return () => {
      cancelled = true
      // Fully release camera + mic when leaving — the browser tab indicator must clear.
      try { streamRef.current?.getTracks().forEach(t => t.stop()) } catch {}
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
      speaker.cancel()
      dictation.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function toggleCam() {
    const track = streamRef.current?.getVideoTracks()[0]
    if (track) { track.enabled = !track.enabled; setCamOn(track.enabled) }
  }

  // ── Interview turn loop ───────────────────────────────────────────────────────
  const askTurn = useCallback(async (userContent) => {
    speaker.cancel() // stop any prior speech/watchdog before a new turn
    setPhase('thinking')
    setCaption('')
    setError('')
    const newMessages = [...messages, { role: 'user', content: userContent }]
    setMessages(newMessages)
    try {
      const full = await chat({
        messages: newMessages,
        systemPrompt: spokenSystemPrompt(analysis, founder),
        onChunk: t => setCaption(t),
        maxTokens: 400, // turns are 2-4 sentences — a tight cap keeps the wait short
      })
      setMessages(prev => [...prev, { role: 'assistant', content: full }])
      const toAnswering = () => { setPhase('answering'); setAnswer(''); if (sttSupported) dictation.start() }
      if (mutedRef.current || !speaker.supported) {
        toAnswering() // voice off — straight to answering, caption stays on screen
      } else {
        setPhase('speaking')
        speaker.speak(full, { rate, onEnd: toAnswering })
      }
    } catch (err) {
      setError(err instanceof QuotaError
        ? `${err.message} Add your own Anthropic key in Interview Prep for unlimited practice.`
        : err.message)
      setPhase('answering')
    }
  }, [messages, analysis, speaker, dictation, rate, founder])

  function begin() {
    startRef.current = Date.now()
    setActiveSpeaker(0)
    askTurn("Hi, I'm ready to begin. Please briefly set the scene for this interview and ask me your first question.")
  }

  // Grab a downscaled frame from the self-view for the tracker rolodex.
  function snapshot() {
    const v = videoRef.current
    if (!v || !camOn || !v.videoWidth) return null
    try {
      const w = 320, h = Math.round((v.videoHeight / v.videoWidth) * w) || 240
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const ctx = c.getContext('2d')
      ctx.translate(w, 0); ctx.scale(-1, 1) // mirror to match the Loom view
      ctx.drawImage(v, 0, 0, w, h)
      return c.toDataURL('image/jpeg', 0.6)
    } catch { return null }
  }

  async function saveToTracker() {
    if (phase === 'setup') return
    const m = analysis.metadata || {}
    if (!recIdRef.current) recIdRef.current = `iv_${Date.now()}`
    const rec = {
      id: recIdRef.current,
      date: Date.now(),
      durationSec: startRef.current ? Math.round((Date.now() - startRef.current) / 1000) : 0,
      company: m.company || '', jobTitle: m.jobTitle || '', candidateName: m.candidateName || '',
      jobUrl: m.jobUrl || '',
      // Carry the Prep Package context (who you met, where you'd be deployed).
      panel: (analysis.prepPeople || [])
        .filter(p => p.url || p.name)
        .map(p => ({ name: nameFromLinkedIn(p.url) || p.name || '', role: p.role || '', url: p.url || '' }))
        .filter(p => p.name || p.url),
      endClients: (analysis.prepClients || [])
        .filter(c => c.url)
        .map(c => ({ name: nameFromDomain(c.url), url: c.url })),
      logo: companyLogo(m.company), snapshot: snapshot(),
      transcript: messages.map(x => ({ role: x.role, content: x.content })),
    }
    await saveInterview(rec)
    setSaved(true) // stays pinned for the rest of the session; re-pin just updates the record
  }

  function submitAnswer() {
    const text = answer.trim()
    if (!text) return
    dictation.stop()
    setActiveSpeaker(s => (s + 1) % INTERVIEWERS.length)
    askTurn(text)
  }

  function skip() {
    dictation.stop()
    setActiveSpeaker(s => (s + 1) % INTERVIEWERS.length)
    askTurn("Let's move on — could you ask me a different question?")
  }

  function repeat() {
    if (!caption) return
    if (mutedRef.current || !speaker.supported) return // captions stay on screen when muted
    setPhase('speaking')
    speaker.speak(caption, { rate, onEnd: () => { setPhase('answering'); if (sttSupported) dictation.start() } })
  }

  // Stop the voice mid-sentence and open the answer box immediately.
  function answerNow() {
    speaker.cancel()
    setPhase('answering')
    if (sttSupported) dictation.start()
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    mutedRef.current = next
    if (next && phase === 'speaking') answerNow() // silence right away, don't make them wait
  }

  function end() {
    speaker.cancel()
    dictation.stop()
    streamRef.current?.getTracks().forEach(t => t.stop())
    onClose()
  }

  const active = INTERVIEWERS[activeSpeaker]

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 0%, #1e1b4b 0%, #0f0a1e 55%, #080510 100%)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 shrink-0">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <span className="text-sm font-semibold">{t('Live Interview')} · {analysis.metadata.jobTitle}</span>
        </div>
        <div className="flex items-center gap-2">
          {phase !== 'setup' && (
            <button
              onClick={saveToTracker}
              title={saved ? t('Update your pinned interview') : t('Pin this interview to your tracker')}
              className={`h-9 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${saved ? 'bg-emerald-600 text-white' : 'bg-white/10 hover:bg-white/20 text-slate-200'}`}
            >
              {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />} {saved ? t('Pinned') : t('Pin')}
            </button>
          )}
          {speaker.supported && (
            <button
              onClick={toggleMute}
              title={muted ? t('Unmute voice') : t('Mute voice — read captions instead')}
              className={`h-9 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${muted ? 'bg-rose-600/80 text-white' : 'bg-white/10 hover:bg-white/20 text-slate-200'}`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
          {speaker.supported && !muted && (
            <button
              onClick={cycleSpeed}
              title={t('Voice playback speed')}
              className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Gauge className="w-4 h-4" /> {rate}×
            </button>
          )}
          <button onClick={end} aria-label={t('End interview')} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CEO in the room — the company's legendary founder, watching from the
          corner. A "|" sets them apart from the three panelists on the stage. */}
      {founder && (
        <div className="absolute right-4 sm:right-6 z-20 flex items-stretch gap-3" style={{ top: 60 }}>
          <div className="w-px self-stretch my-1" style={{ background: 'rgba(255,255,255,0.16)' }} />
          <div className="flex flex-col items-center gap-1">
            <div className="relative">
              <FounderAvatar founder={founder} size={54} />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-extrabold tracking-wide px-1.5 py-[1px] rounded-full" style={{ background: '#f5d90a', color: '#1a1500' }}>CEO</span>
            </div>
            <span className="text-[10px] font-semibold text-slate-200 leading-tight max-w-[78px] text-center">{founder.name}</span>
            <span className="flex items-center gap-1 text-[9px] text-slate-400"><Eye className="w-2.5 h-2.5" /> {t('watching')}</span>
          </div>
        </div>
      )}

      {/* Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-8 min-h-0">
        {/* Interviewer panel */}
        <div className="flex items-end gap-6 sm:gap-10">
          {INTERVIEWERS.map((p, i) => (
            <Avatar key={p.name} person={p} active={phase === 'speaking' && i === activeSpeaker} />
          ))}
        </div>

        {/* Caption / status */}
        <div className="w-full max-w-2xl text-center min-h-[96px] flex items-center justify-center">
          {phase === 'setup' && (
            <p className="text-slate-300 text-lg leading-relaxed">
              {t('Your panel is ready. When you click')} <span className="font-semibold text-white">{t('Start')}</span>{t(", they'll ask questions out loud — answer by speaking, just like a real interview.")}
            </p>
          )}
          {phase === 'thinking' && !caption && (
            <span className="flex items-center gap-2 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /> {active.name} {t('is thinking…')}</span>
          )}
          {(phase === 'thinking' || phase === 'speaking' || phase === 'answering') && caption && (
            <p className={`text-slate-100 text-xl sm:text-2xl leading-relaxed font-medium ${phase === 'thinking' ? 'typing-cursor' : ''}`} style={{ textShadow: '0 2px 12px rgba(0,0,0,0.5)' }}>
              "{caption}"
            </p>
          )}
          {error && <p className="text-rose-300 text-sm">{error}</p>}
        </div>

        {/* Candidate live answer (during answering) */}
        {phase === 'answering' && (
          <div className="w-full max-w-2xl">
            <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3">
              <textarea
                value={answer + (dictation.listening && dictation.interim ? ` ${dictation.interim}` : '')}
                onChange={e => setAnswer(e.target.value)}
                placeholder={sttSupported ? t('Speak your answer… (or type here)') : t('Type your answer…')}
                rows={2}
                className="w-full bg-transparent text-slate-100 placeholder:text-slate-500 text-sm focus:outline-none resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Self-view bubble */}
      <div className="absolute bottom-24 right-6 sm:bottom-28 sm:right-8">
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-white/30 shadow-2xl bg-slate-900">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
          {(!camOn || camError) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-500">
              <VideoOff className="w-7 h-7" />
            </div>
          )}
          {dictation.listening && (
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[10px] text-white bg-rose-600/90 rounded-full px-2 py-0.5">
              <Mic className="w-3 h-3" /> {t('live')}
            </span>
          )}
        </div>
        {camError && <p className="text-[10px] text-slate-500 mt-1.5 max-w-[150px] text-right">{camError}</p>}
      </div>

      {/* Controls */}
      <div className="shrink-0 px-6 pb-6 pt-2 flex items-center justify-center gap-3">
        {phase === 'setup' ? (
          <button onClick={begin} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors shadow-lg">
            <Play className="w-5 h-5" /> {t('Start Interview')}
          </button>
        ) : phase === 'ended' ? null : (
          <>
            <button onClick={toggleCam} title={camOn ? t('Turn camera off') : t('Turn camera on')}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 flex items-center justify-center transition-colors">
              {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </button>

            {phase === 'answering' && sttSupported && (
              <button onClick={dictation.toggle} title={dictation.listening ? t('Pause mic') : t('Resume mic')}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${dictation.listening ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-white/10 hover:bg-white/20 text-slate-100'}`}>
                {dictation.listening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
            )}

            <button onClick={repeat} disabled={!caption || phase === 'thinking' || phase === 'speaking' || muted} title={t('Repeat question')}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 text-slate-100 flex items-center justify-center transition-colors">
              <RotateCcw className="w-5 h-5" />
            </button>

            {phase === 'speaking' && (
              <button onClick={answerNow}
                title={t('Stop the voice and answer now')}
                className="inline-flex items-center gap-2 px-5 h-12 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors">
                <VolumeX className="w-4 h-4" /> {t('Answer now')}
              </button>
            )}

            {phase === 'answering' && (
              <button onClick={submitAnswer} disabled={!answer.trim()}
                className="inline-flex items-center gap-2 px-5 h-12 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold transition-colors">
                <Send className="w-4 h-4" /> {t('Send answer')}
              </button>
            )}

            {/* Skip works even while the interviewer is talking — it cuts them off. */}
            <button onClick={skip} disabled={phase === 'thinking'} title={t('Skip / next question')}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 text-slate-100 flex items-center justify-center transition-colors">
              <SkipForward className="w-5 h-5" />
            </button>

            <button onClick={end} title={t('End interview')}
              className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors">
              <PhoneOff className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
