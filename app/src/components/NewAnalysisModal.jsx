import { useState, useEffect, useRef } from 'react'
import { Sparkles, Globe, FileText, Upload, Check, X, BookOpen, Compass, Loader2, AlertCircle } from 'lucide-react'
import { analyze, QuotaError } from '../lib/api.js'
import { extractPDFText } from '../lib/pdf.js'
import { fetchURLText, fetchURLTextRendered } from '../lib/fetchUrl.js'
import { loadResumes, saveResume, syncResumes, SOURCE_LABEL, fmtResumeDate } from '../lib/resumes.js'
import { useLang } from '../i18n.jsx'

// New Analysis — a pop-up modal (no tab switch). No paste box, no name field:
// capture the JD (Upload PDF / From URL) and pick a résumé, then run. While it
// runs, a storytelling loader in the landing's theme — its final beat is gated
// on the real analyze() call.
// Recreates design_handoff_navigation_revamp/prototype/NewAnalysisModal.jsx.

// Minimum usable text. JS-rendered / login-walled job pages (Apple, LinkedIn,
// Workday…) scrape down to a few hundred chars of page chrome — caught here so
// we steer to a PDF immediately instead of "capturing" junk then failing.
const MIN_USABLE_CHARS = 500

// ── Captured-source chip (replaces the old textarea) ──
function SourceChip({ icon: Icon, label, onClear, t }) {
  return (
    <div className="flex items-center gap-2.5" style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
      <span className="flex items-center justify-center shrink-0" style={{ width: 34, height: 34, borderRadius: 'var(--radius-sm)', background: 'var(--surface-card)', color: 'var(--accent)' }}>
        <Icon style={{ width: 17, height: 17 }} />
      </span>
      <div className="flex-1 min-w-0">
        <div className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-tint)' }}>{label}</div>
        <div className="inline-flex items-center gap-1" style={{ fontSize: 11.5, color: 'var(--data-green)' }}><Check style={{ width: 12, height: 12 }} /> {t('Captured')}</div>
      </div>
      <button onClick={onClear} className="p-1 hover:opacity-70" style={{ color: 'var(--text-secondary)' }} aria-label={t('Clear')}><X style={{ width: 15, height: 15 }} /></button>
    </div>
  )
}

function OptBtn({ icon: Icon, children, onClick, busy }) {
  return (
    <button onClick={onClick} disabled={busy}
      className="flex-1 inline-flex items-center justify-center gap-1.5 transition-all hover:opacity-90 disabled:opacity-60"
      style={{ padding: '11px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
      {busy ? <Loader2 className="animate-spin" style={{ width: 16, height: 16 }} /> : <Icon style={{ width: 16, height: 16 }} />} {children}
    </button>
  )
}

// Capture sub-block shared by JD + résumé (handles PDF upload, URL fetch, busy/error).
export function Capture({ kind, captured, onCapture, onClear, savedItems, onPickSaved, t }) {
  const [mode, setMode] = useState(null) // null | 'url'
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  // Fetch-failure escape hatches — hidden until a fetch actually goes awry so
  // the URL path stays the hero. `rescuing` powers the "sending in a real
  // browser…" delight beat; `pasteOpen` reveals the always-works paste box.
  const [rescuing, setRescuing] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasted, setPasted] = useState('')
  const fileRef = useRef(null)

  async function handlePDF(e) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setBusy(true); setErr('')
    try {
      const { text } = await extractPDFText(file)
      const len = text.trim().length
      if (len < MIN_USABLE_CHARS) {
        throw new Error(t('That PDF had very little readable text (only {n} characters) — it may be a scanned image. Try a text-based PDF.', { n: len }))
      }
      onCapture({ kind: 'pdf', label: file.name, text })
    } catch (e2) { setErr(e2.message) } finally {
      setBusy(false)
      // Safari revokes File handles when the input's value is cleared —
      // reset only after the read has finished, never before.
      input.value = ''
    }
  }
  async function handleFetch() {
    const u = url.trim(); if (!u) return
    setBusy(true); setErr(''); setRescuing(false)
    try {
      let text = ''
      try {
        text = await fetchURLText(u)
        if (text.trim().length < MIN_USABLE_CHARS) throw new Error('thin')
      } catch {
        // The plain fetch hit a bot wall (or came back as page chrome) — send
        // in a real headless browser and let the user watch the rescue.
        setRescuing(true)
        text = await fetchURLTextRendered(u)
        if (text.trim().length < MIN_USABLE_CHARS) throw new Error('thin')
      }
      onCapture({ kind: 'url', label: u, text, url: u })
      setMode(null); setUrl(''); setPasteOpen(false); setPasted('')
    } catch {
      // Both rails lost. Reveal the paste box — the fallback that always works.
      setErr(kind === 'resume'
        ? t('That page wouldn’t open for us — some sites block all robots. Paste your résumé text below instead; that always works.')
        : t('That page wouldn’t open for us — some job boards block all robots. Paste the job text below instead; that always works.'))
      setPasteOpen(true)
    } finally { setBusy(false); setRescuing(false) }
  }

  function usePasted() {
    const text = pasted.trim()
    if (text.length < MIN_USABLE_CHARS) return
    onCapture({ kind: 'paste', label: kind === 'resume' ? t('Pasted résumé') : t('Pasted job description'), text, url: url.trim() || undefined })
    setMode(null); setUrl(''); setPasteOpen(false); setPasted(''); setErr('')
  }

  if (captured) {
    return <SourceChip icon={captured.kind === 'url' ? Globe : FileText} label={captured.label} onClear={onClear} t={t} />
  }

  return (
    <div>
      {/* Saved résumés (résumé field only) */}
      {savedItems && savedItems.length > 0 && (
        <div className="flex flex-col gap-2" style={{ marginBottom: 10 }}>
          {savedItems.slice(0, 4).map(r => (
            <button key={r.id} onClick={() => onPickSaved(r)}
              className="flex items-center gap-2.5 w-full text-left hover:opacity-90"
              style={{ padding: '11px 13px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              <FileText style={{ width: 16, height: 16, color: 'var(--text-muted)' }} />
              <span className="truncate flex-1">{r.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0" style={{ background: 'var(--track)', color: 'var(--text-secondary)' }}>{t('Saved')}</span>
            </button>
          ))}
        </div>
      )}

      {mode === 'url' ? (
        <div className="flex gap-2">
          <div className="flex-1 flex items-center gap-2" style={{ padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
            <Globe style={{ width: 16, height: 16, color: 'var(--text-muted)' }} />
            <input autoFocus value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleFetch()}
              placeholder={kind === 'resume' ? 'https://linkedin.com/in/you' : 'https://careers.example.com/role'}
              className="flex-1 bg-transparent outline-none" style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)' }} />
          </div>
          <button onClick={handleFetch} disabled={!url.trim() || busy}
            className="px-3 rounded-md text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
            {busy ? <Loader2 className="animate-spin w-4 h-4" /> : t('Fetch')}
          </button>
          <button onClick={() => { setMode(null); setUrl('') }} className="px-2 hover:opacity-70" style={{ color: 'var(--text-secondary)' }}><X className="w-4 h-4" /></button>
        </div>
      ) : (
        <div className="flex gap-2">
          <OptBtn icon={Upload} onClick={() => fileRef.current?.click()} busy={busy}>{t('Upload PDF')}</OptBtn>
          <OptBtn icon={Globe} onClick={() => { setErr(''); setMode('url') }}>{t('From URL')}</OptBtn>
        </div>
      )}
      <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={handlePDF} className="hidden" />

      {/* The delight beat — only while the rescue rail is actually running. */}
      {busy && rescuing && (
        <p className="mt-2 text-xs flex items-center gap-1.5" style={{ color: 'var(--accent-hover)', fontFamily: 'var(--font-display)', fontSize: 14 }}>
          🧞 {t('This site blocks robots — sending in a real browser…')}
        </p>
      )}

      {err && <p className="mt-2 text-xs flex items-center gap-1.5" style={{ color: 'var(--data-red)' }}><AlertCircle className="w-3.5 h-3.5 shrink-0" /> {err}</p>}

      {/* The always-works escape hatch — revealed only after a fetch failure. */}
      {pasteOpen && !captured && (
        <div className="mt-2">
          <textarea
            value={pasted}
            onChange={e => setPasted(e.target.value)}
            rows={6}
            placeholder={kind === 'resume' ? t('Select everything on your résumé page, copy, and paste it here') : t('Select everything on the job page, copy, and paste it here')}
            className="w-full text-sm px-3 py-2 outline-none"
            style={{ background: 'var(--surface-input)', border: '1px solid var(--border-input)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontFamily: 'var(--font-body)', resize: 'vertical' }}
          />
          <div className="flex items-center justify-between mt-1.5" style={{ gap: 10 }}>
            <span className="text-[11px]" style={{ color: pasted.trim().length >= MIN_USABLE_CHARS ? 'var(--data-green)' : 'var(--text-muted)' }}>
              {t('{n} characters — {min} minimum', { n: pasted.trim().length, min: MIN_USABLE_CHARS })}
            </span>
            <button onClick={usePasted} disabled={pasted.trim().length < MIN_USABLE_CHARS}
              className="px-3 py-1.5 rounded-md text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
              {t('Use this text')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Storytelling loading screen — landing-themed; the final "ready" beat waits for
// the real analyze() promise (held in `result`).
export function RunningStory({ result, error, onComplete, t }) {
  const beats = [
    { Icon: Globe,    line: 'Reading the job description…', sub: 'Pulling out responsibilities, must-haves, and nice-to-haves.' },
    { Icon: BookOpen, line: 'Matching your experience…',    sub: 'Lining your résumé up against every requirement.' },
    { Icon: Compass,  line: 'Scoring the fit…',             sub: 'Where you shine, where to prepare.' },
    { Icon: Sparkles, line: 'Pinning it to the board…',     sub: 'Laying out your post-it match cards.' },
  ]
  const [step, setStep] = useState(0)
  const [slow, setSlow] = useState(false)
  const done = !!result

  // A real (local) analyze runs ~25–40s; after the beats finish we hold on the
  // last beat. Surface a reassurance line if it's taking a while.
  useEffect(() => {
    if (done) return
    const id = setTimeout(() => setSlow(true), 9000)
    return () => clearTimeout(id)
  }, [done])

  // Advance beats on a timer, holding on the last beat until the real result lands.
  useEffect(() => {
    if (done || error) return
    if (step >= beats.length - 1) return
    const id = setTimeout(() => setStep(s => s + 1), 1150)
    return () => clearTimeout(id)
  }, [step, done, error])

  // Once the analysis is really ready, show the "ready" beat then hand off.
  useEffect(() => {
    if (!done) return
    const id = setTimeout(() => onComplete(result), 800)
    return () => clearTimeout(id)
  }, [done])

  const cur = beats[Math.min(step, beats.length - 1)]
  const CurIcon = done ? Check : cur.Icon

  return (
    <div className="flex flex-col items-center justify-center text-center"
      style={{ gap: 24, padding: '44px 24px 52px', minHeight: 360, borderRadius: '0 0 var(--radius-xl) var(--radius-xl)', backgroundImage: 'radial-gradient(circle, var(--bg-page-dot) 1px, transparent 1px)', backgroundSize: 'var(--dot-grid-size) var(--dot-grid-size)' }}>
      {/* Badge keeps a gentle infinite pulse while waiting so the long hold on
          the last beat never reads as frozen; a one-shot pop on completion. */}
      <div className={`flex items-center justify-center ${done ? '' : 'cc-loader-badge'}`}
        style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', color: 'var(--accent)', boxShadow: 'var(--shadow-raised)', animation: done ? 'cc-companionPop 0.35s var(--ease-settle)' : undefined }}>
        <CurIcon key={done ? 'done' : cur.line} style={{ width: 38, height: 38 }} />
      </div>
      <div className="text-center" style={{ maxWidth: 460 }}>
        <h2 key={done ? 'ready' : cur.line} style={{ margin: '0 0 10px', fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }}>
          {done ? t('Your analysis is ready') : t(cur.line)}
        </h2>
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--text-secondary)' }}>
          {done ? t('Opening your match board…') : (slow ? t('Hang tight — a thorough match can take up to a minute.') : t(cur.sub))}
        </p>
      </div>
      <div className="flex" style={{ gap: 8 }}>
        {beats.map((_, i) => {
          const active = i === Math.min(step, beats.length - 1) && !done
          return (
            <span key={i} className={active ? 'cc-loader-dot' : ''}
              style={{ width: active ? 26 : 8, height: 8, borderRadius: 99, background: (i < step || done || active) ? 'var(--accent)' : 'var(--track)', transition: 'all var(--dur-base) var(--ease-out)' }} />
          )
        })}
      </div>
    </div>
  )
}

export default function NewAnalysisModal({ onClose, onComplete }) {
  const { t } = useLang()
  const [view, setView] = useState('form') // form | running
  const [jd, setJd] = useState(null)        // { kind, label, text, url? }
  const [resume, setResume] = useState(null)
  const [saved, setSaved] = useState(() => loadResumes())
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const cancelledRef = useRef(false)

  useEffect(() => { syncResumes().then(setSaved).catch(() => {}) }, [])

  // Esc closes — only in the form view (never mid-run).
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && view === 'form') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, view])

  const ready = jd && resume

  async function pickSavedResume(r) {
    setResume({ kind: 'saved', label: r.name, text: r.text })
  }

  // Keep uploaded/fetched résumés in the library for next time.
  async function captureResume(c) {
    setResume(c)
    if (c.kind !== 'saved') {
      try {
        const name = c.label?.replace(/\.(pdf|txt)$/i, '') || t('Résumé')
        setSaved(await saveResume({ id: `rsm_${Date.now()}`, name, text: c.text, source: c.kind === 'url' ? 'url' : 'upload', url: c.url || '', date: Date.now() }))
      } catch {}
    }
  }

  async function run() {
    setView('running'); setError(''); setResult(null); cancelledRef.current = false
    try {
      const parsed = await analyze({ jd: jd.text, resume: resume.text, candidateName: '' })
      if (cancelledRef.current) return    // user cancelled while it ran
      parsed.sourceResume = resume.text
      parsed.sourceJD = jd.text
      parsed.metadata = parsed.metadata || {}
      parsed.metadata.analysisDate = new Date().toISOString().slice(0, 10)
      if (jd.url) parsed.metadata.jobUrl = jd.url
      if (jd.kind === 'pdf') parsed.metadata.jdFileName = jd.label
      setResult(parsed)
    } catch (err) {
      const msg = err instanceof QuotaError ? err.message : (err.message || t('Something went wrong — please try again.'))
      setError(msg)
      setView('form')
    }
  }

  const running = view === 'running'

  // The X cancels mid-run (with a confirm); closes outright in the form view.
  function handleX() {
    if (running) setConfirmCancel(true)
    else onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', padding: 24 }}
      onClick={() => { if (!running) onClose() }}>
      <div onClick={e => e.stopPropagation()} className="relative overflow-y-auto"
        style={{ width: 'min(640px, 100%)', maxHeight: '88vh', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header — persists across form + running so the loader plays in the
            same frame and the X stays available to cancel. */}
        <div className="flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div className="flex items-center gap-2.5">
            <Sparkles style={{ width: 18, height: 18, color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1, whiteSpace: 'nowrap' }}>{t('New analysis')}</h2>
          </div>
          <button onClick={handleX} className="flex items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)' }} aria-label={running ? t('Cancel analysis') : t('Close')}>
            <X style={{ width: 17, height: 17 }} />
          </button>
        </div>

        {running ? (
          <RunningStory result={result} error={error} onComplete={onComplete} t={t} />
        ) : (
          <div style={{ padding: '22px 24px 26px' }}>
            {/* Job description */}
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', margin: '0 0 10px' }}>{t('Job description')}</p>
            <Capture kind="jd" captured={jd} onCapture={setJd} onClear={() => setJd(null)} t={t} />

            {/* Résumé */}
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', margin: '22px 0 10px' }}>{t('Choose a résumé')}</p>
            <Capture kind="resume" captured={resume} onCapture={captureResume} onClear={() => setResume(null)} savedItems={saved} onPickSaved={pickSavedResume} t={t} />

            {error && (
              <p className="mt-4 text-sm flex items-center gap-2" style={{ color: 'var(--data-red)' }}><AlertCircle className="w-4 h-4 shrink-0" /> {error}</p>
            )}

            <button onClick={run} disabled={!ready}
              className="w-full inline-flex items-center justify-center gap-2 font-semibold transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ marginTop: 24, padding: '12px', borderRadius: 'var(--radius-lg)', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 15 }}>
              <Sparkles style={{ width: 16, height: 16 }} /> {t('Run analysis')}
            </button>
            {!ready && (
              <p className="text-center" style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: 'var(--text-muted)', margin: '10px 0 0' }}>
                {t('add a job description and a résumé to begin')}
              </p>
            )}
          </div>
        )}

        {/* Cancel confirmation — sits over the card while the analysis runs. */}
        {confirmCancel && (
          <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'color-mix(in srgb, var(--surface-card) 90%, transparent)', backdropFilter: 'blur(2px)', borderRadius: 'var(--radius-xl)' }}>
            <div className="text-center" style={{ padding: 28, maxWidth: 360 }}>
              <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)' }}>{t('Cancel this analysis?')}</h3>
              <p style={{ margin: '0 0 20px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{t('The match in progress will be discarded.')}</p>
              <div className="flex gap-2.5 justify-center">
                <button onClick={() => setConfirmCancel(false)}
                  className="font-semibold hover:opacity-90" style={{ padding: '10px 18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 14 }}>
                  {t('Keep going')}
                </button>
                <button onClick={() => { cancelledRef.current = true; onClose() }}
                  className="font-semibold hover:opacity-90" style={{ padding: '10px 18px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--data-red)', color: '#fff', fontSize: 14 }}>
                  {t('Yes, cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
