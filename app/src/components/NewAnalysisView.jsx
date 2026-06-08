import { useState, useRef, useEffect } from 'react'
import { FileText, User, Loader2, AlertCircle, Paperclip, Link2, X, Check, Sparkles, KeyRound } from 'lucide-react'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { analyze, getUsage, QuotaError } from '../lib/api.js'
import { extractPDFText } from '../lib/pdf.js'
import { useSettings } from '../settings.jsx'
import { useAuth } from '../auth.jsx'
import { getProvider } from '../lib/providers/index.js'
import { useLang } from '../i18n.jsx'

// ─── URL → text extraction ──────────────────────────────────────────────────

function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,nav,footer,header,aside,noscript,iframe,svg').forEach(el => el.remove())
  return (doc.body?.textContent || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function fetchURLText(url) {
  // Local dev: route through backend which handles Cloudflare-protected sites
  // and has special handling for known job board APIs (SmartRecruiters, etc.)
  if (IS_LOCAL) {
    const res = await fetch('/api/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || `Backend error ${res.status}`)
    return data.text
  }

  // Production (GitHub Pages): reader proxies. Jina reads HTML *and* PDFs and is
  // CORS-friendly; allorigins is the fallback for HTML pages.
  const withTimeout = (p, ms) => {
    const c = new AbortController()
    const timer = setTimeout(() => c.abort(), ms)
    return { signal: c.signal, done: () => clearTimeout(timer) }
  }

  // 1) r.jina.ai — returns clean text (and extracts PDFs)
  try {
    const w = withTimeout(null, 25000)
    const res = await fetch(`https://r.jina.ai/${url}`, { signal: w.signal })
    w.done()
    if (res.ok) {
      const text = (await res.text()).trim()
      if (text.length >= 80) return text
    }
  } catch { /* fall through */ }

  // 2) allorigins fallback (HTML only)
  const w = withTimeout(null, 18000)
  try {
    const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, { signal: w.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { contents } = await res.json()
    const text = htmlToText(contents || '')
    if (text.length < 80) throw new Error('Very little text found — the page may need a login, or block scrapers. Try uploading a PDF or pasting the text.')
    return text
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The page took too long to respond — try uploading a PDF or pasting the text instead.')
    throw new Error(err.message || 'Could not fetch that URL — try uploading a PDF or pasting the text instead.')
  } finally {
    w.done()
  }
}

// ─── Shared styles ───────────────────────────────────────────────────────────

const paperCard = {
  backgroundColor: 'var(--bg-card)',
  boxShadow: '0 2px 10px rgba(0,0,0,0.09), 0 1px 3px rgba(0,0,0,0.05)',
  borderRadius: '4px',
  border: '1px solid var(--border-card)',
}

const inkInput = {
  background: 'var(--bg-input)',
  border: '1px solid var(--border-input)',
  borderRadius: '6px',
  color: 'var(--text-primary)',
  outline: 'none',
}

// ─── Reusable InputSection ───────────────────────────────────────────────────

function InputSection({ title, icon: Icon, value, onChange, placeholder, rows = 14 }) {
  const { t } = useLang()
  const [urlVisible, setUrlVisible] = useState(false)
  const [urlValue, setUrlValue] = useState('')
  const [status, setStatus] = useState(null) // null | { type, msg }
  const fileRef = useRef(null)

  async function handlePDF(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setStatus({ type: 'loading', msg: t('Reading {file}…', { file: file.name }) })
    try {
      const { text, pages } = await extractPDFText(file)
      if (!text.trim()) throw new Error(t('No readable text found — the PDF may be a scanned image.'))
      onChange(text)
      setStatus({ type: 'ok', msg: t('✓ Extracted from PDF ({pages} pages, {chars} chars)', { pages, chars: text.length.toLocaleString() }) })
    } catch (err) {
      setStatus({ type: 'err', msg: err.message })
    }
  }

  async function handleFetch() {
    const url = urlValue.trim()
    if (!url) return
    setStatus({ type: 'loading', msg: t('Fetching page…') })
    try {
      const text = await fetchURLText(url)
      onChange(text)
      setUrlVisible(false)
      setStatus({ type: 'ok', msg: t('✓ Fetched from URL ({chars} chars)', { chars: text.length.toLocaleString() }) })
    } catch (err) {
      setStatus({ type: 'err', msg: err.message })
    }
  }

  const statusColor = status?.type === 'ok' ? '#15803d' : status?.type === 'err' ? '#b91c1c' : '#92400e'

  return (
    <div style={paperCard} className="p-5 flex flex-col gap-3">

      {/* Label row */}
      <div className="flex items-center justify-between">
        <label
          className="flex items-center gap-1.5 font-bold"
          style={{ fontFamily: 'Caveat, cursive', fontSize: '18px', color: 'var(--text-primary)' }}
        >
          <Icon className="w-4 h-4" style={{ color: '#92400e', opacity: 0.7 }} />
          {t(title)}
        </label>

        <div className="flex items-center gap-1.5">
          {/* PDF button */}
          <button
            onClick={() => { setUrlVisible(false); fileRef.current?.click() }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all hover:opacity-80"
            style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
            title={t('Upload a PDF file')}
          >
            <Paperclip className="w-3 h-3" />
            {t('Upload PDF')}
          </button>

          {/* URL button */}
          <button
            onClick={() => setUrlVisible(v => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all hover:opacity-80"
            style={urlVisible
              ? { background: '#dbeafe', color: '#1e40af', border: '1px solid #bfdbfe' }
              : { background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }
            }
            title={t('Fetch from a URL')}
          >
            <Link2 className="w-3 h-3" />
            {t('From URL')}
          </button>

          {/* Clear */}
          {value && (
            <button
              onClick={() => { onChange(''); setStatus(null) }}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-all hover:opacity-80"
              style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
              title={t('Clear text')}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Hidden file input */}
        <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={handlePDF} className="hidden" />
      </div>

      {/* Inline URL fetcher */}
      {urlVisible && (
        <div
          className="flex items-center gap-2 p-2 rounded-lg"
          style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}
        >
          <Link2 className="w-3.5 h-3.5 shrink-0" style={{ color: '#0369a1' }} />
          <input
            type="url"
            value={urlValue}
            onChange={e => setUrlValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleFetch()}
            placeholder="https://careers.example.com/job/…"
            className="flex-1 text-xs bg-transparent focus:outline-none"
            style={{ color: '#1e3a5f' }}
            autoFocus
          />
          <button
            onClick={handleFetch}
            disabled={!urlValue.trim() || status?.type === 'loading'}
            className="px-3 py-1 rounded text-xs font-medium transition-all disabled:opacity-40"
            style={{ background: '#0369a1', color: '#fff' }}
          >
            {status?.type === 'loading' ? <Loader2 className="w-3 h-3 animate-spin" /> : t('Fetch →')}
          </button>
          <button onClick={() => { setUrlVisible(false); setUrlValue('') }} style={{ color: '#0369a1', opacity: 0.5 }}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Status line */}
      {status && (
        <p
          className="text-xs flex items-center gap-1.5"
          style={{ color: statusColor, fontFamily: status.type === 'loading' ? 'inherit' : 'Caveat, cursive', fontSize: status.type === 'loading' ? '12px' : '14px' }}
        >
          {status.type === 'loading' && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
          {status.msg}
        </p>
      )}

      {/* Textarea */}
      <textarea
        value={value}
        onChange={e => { onChange(e.target.value); if (status?.type !== 'loading') setStatus(null) }}
        placeholder={t(placeholder)}
        rows={rows}
        className="w-full resize-none text-sm focus:outline-none"
        style={{
          ...inkInput,
          padding: '10px 12px',
          lineHeight: '1.6',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      />

      {/* Char count */}
      <p className="text-xs text-right" style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', color: 'var(--text-muted)' }}>
        {value.length > 0 ? `${value.length.toLocaleString()} ${t('chars')}` : t('empty')}
      </p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function NewAnalysisView({ onAnalysisCreated, onOpenSettings }) {
  const { t } = useLang()
  const { provider, hasKey } = useSettings()
  const { user, enabled: authEnabled, signInWithGoogle } = useAuth()
  const [jd, setJd] = useState('')
  const [resume, setResume] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [usage, setUsage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')

  // Free-tier quota (only meaningful when running on the trial proxy).
  const onTrial = !IS_LOCAL && !hasKey && !!TRIAL_URL
  useEffect(() => {
    if (onTrial) getUsage().then(setUsage).catch(() => {})
    else setUsage(null)
  }, [onTrial])

  async function runAnalysis() {
    if (!jd.trim() || !resume.trim()) {
      setError(t('Both fields are required — provide a job description and a resume.'))
      return
    }
    setLoading(true)
    setError('')
    setProgress(t('Sending for analysis…'))

    try {
      const parsed = await analyze({ jd, resume, candidateName })
      // Keep the source text so the résumé builder can reuse it (user's own data).
      parsed.sourceResume = resume
      parsed.sourceJD = jd
      setProgress(t('Parsing results…'))
      if (onTrial) getUsage().then(setUsage).catch(() => {})
      onAnalysisCreated(parsed)
    } catch (err) {
      if (err instanceof QuotaError) {
        setError(`${err.message} ${t('Add your own API key in Settings for unlimited analyses.')}`)
        onOpenSettings?.()
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
      setProgress('')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-5">

      {/* Pro: cross-device sync banner */}
      {authEnabled && (
        user ? (
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm" style={{ background: 'var(--bg-tint)', border: '1px solid var(--border-tint)', color: 'var(--text-tint)' }}>
            <Check className="w-4 h-4 shrink-0" style={{ color: '#15803d' }} />
            {t('Synced to your account — your analyses follow you everywhere.')}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg px-3 py-2.5" style={{ background: 'var(--bg-tint)', border: '1px solid var(--border-tint)' }}>
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: '#fbbf24', color: '#2c1f14' }}>Pro</span>
            <p className="text-sm flex-1 min-w-0" style={{ color: 'var(--text-tint)' }}>
              {t('Sign in to sync your analyses across every device — free.')}
            </p>
            <button onClick={signInWithGoogle} className="shrink-0 px-3 py-1.5 rounded-md text-xs font-semibold transition-all hover:opacity-90" style={{ background: '#92400e', color: '#fef9ec' }}>
              {t('Sign in')}
            </button>
          </div>
        )
      )}

      {/* Page title */}
      <div>
        <h1 style={{ fontFamily: 'Caveat, cursive', fontSize: '30px', color: 'var(--text-primary)', fontWeight: 700 }}>
          {t('New Job Analysis')}
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {t('Provide the job description and resume — paste text, upload a PDF, or fetch from a URL.')}
        </p>
      </div>

      {/* Model status + name row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {IS_LOCAL ? (
          <div style={{ ...paperCard, borderColor: '#bbf7d0' }} className="p-4 flex items-center gap-3">
            <span className="text-lg">✓</span>
            <div>
              <p className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: '#14532d' }}>
                Claude Code OAuth
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#4ade80' }}>
                {t('Using your Claude Code session — no API key needed')}
              </p>
            </div>
          </div>
        ) : hasKey ? (
          <button onClick={onOpenSettings} style={{ ...paperCard, borderColor: '#bbf7d0' }} className="p-4 flex items-center gap-3 text-left hover:opacity-90">
            <KeyRound className="w-5 h-5" style={{ color: '#15803d' }} />
            <div className="flex-1">
              <p className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: '#14532d' }}>
                {t('Using {provider} · your key', { provider: getProvider(provider).label })}
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#16a34a' }}>{t('Unlimited · sent only to your provider')}</p>
            </div>
            <span className="text-xs underline" style={{ color: 'var(--text-muted)' }}>{t('change')}</span>
          </button>
        ) : onTrial ? (
          <div style={paperCard} className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4" style={{ color: '#92400e' }} />
              <span className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: 'var(--text-primary)' }}>{t('Free tier')}</span>
              {usage && (
                <span className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: usage.analyses.remaining > 0 ? '#dcfce7' : '#fee2e2', color: usage.analyses.remaining > 0 ? '#166534' : '#991b1b' }}>
                  {t('{n} of {limit} left today', { n: usage.analyses.remaining, limit: usage.analyses.limit })}
                </span>
              )}
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              {t('Run up to {n} analyses a day for free.', { n: usage?.analyses.limit ?? 3 })}
            </p>
            <button onClick={onOpenSettings} className="text-xs mt-2 inline-flex items-center gap-1 font-medium" style={{ color: '#92400e' }}>
              <KeyRound className="w-3 h-3" /> {t('Use your own API key for unlimited')}
            </button>
          </div>
        ) : (
          <button onClick={onOpenSettings} style={paperCard} className="p-4 text-left hover:opacity-90">
            <span className="block mb-1 font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: 'var(--text-primary)' }}>
              🔑 {t('Add your API key')}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('Choose a provider and add your key in Settings to run analyses.')}
            </span>
          </button>
        )}

        <div style={paperCard} className="p-4">
          <label
            className="block mb-2 font-bold"
            style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: 'var(--text-primary)' }}
          >
            <User className="w-4 h-4 inline mr-1 opacity-60" />
            {t('Candidate Name')}
          </label>
          <input
            type="text"
            value={candidateName}
            onChange={e => setCandidateName(e.target.value)}
            placeholder={t('e.g. Jane Smith')}
            className="w-full text-sm focus:outline-none px-3 py-2 rounded-lg"
            style={inkInput}
          />
        </div>
      </div>

      {/* Two input sections side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputSection
          title="Job Description"
          icon={FileText}
          value={jd}
          onChange={setJd}
          placeholder="Paste the full job description — title, responsibilities, qualifications…
Or use the buttons above to upload a PDF or fetch from a URL (e.g. a careers page link)."
        />
        <InputSection
          title="Resume"
          icon={User}
          value={resume}
          onChange={setResume}
          placeholder="Paste your resume text — work history, skills, certifications, achievements…
Or upload your resume PDF using the button above."
        />
      </div>

      {/* Error */}
      {error && (
        <div
          className="flex items-start gap-3 rounded-lg p-4"
          style={{ background: '#fef2f2', border: '1px solid #fecaca' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#b91c1c' }} />
          <p className="text-sm" style={{ color: '#b91c1c' }}>{error}</p>
        </div>
      )}

      {/* Generate button */}
      <div className="flex items-center gap-4">
        <button
          onClick={runAnalysis}
          disabled={loading || !jd.trim() || !resume.trim()}
          className="flex items-center gap-2 px-7 py-2.5 rounded-lg font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
          style={{ background: '#92400e', color: '#fef9ec', boxShadow: '0 2px 6px rgba(0,0,0,0.15)', fontFamily: 'Caveat, cursive', fontSize: '17px' }}
        >
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> {progress}</>
            : t('✦ Generate Analysis')
          }
        </button>
        {!loading && (jd.trim() && resume.trim()) && (
          <p className="text-xs italic" style={{ color: 'var(--text-muted)', fontFamily: 'Caveat, cursive', fontSize: '14px' }}>
            {t('~30–60 seconds · uses Claude Sonnet')}
          </p>
        )}
      </div>

      <p className="text-xs" style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', color: 'var(--text-muted)' }}>
        {t('Note: URL fetching works best on public job postings. Pages behind a login wall may return limited content — use PDF upload or paste for those.')}
      </p>
    </div>
  )
}
