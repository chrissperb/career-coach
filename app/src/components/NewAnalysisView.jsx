import { useState, useRef } from 'react'
import { FileText, User, Loader2, AlertCircle, Paperclip, Link2, X, Check } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'

const IS_LOCAL = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

// Point worker at local build to avoid version mismatch
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href

// ─── PDF text extraction ────────────────────────────────────────────────────

async function extractPDFText(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const lineMap = new Map()
    content.items.forEach(item => {
      if (!('str' in item)) return
      const y = Math.round(item.transform[5])
      lineMap.set(y, (lineMap.get(y) || '') + item.str + ' ')
    })
    const sorted = [...lineMap.entries()].sort((a, b) => b[0] - a[0])
    pages.push(sorted.map(([, t]) => t.trim()).join('\n'))
  }
  return { text: pages.join('\n\n'), pages: pdf.numPages }
}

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

  // Production (GitHub Pages): client-side CORS proxy fallback
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 18000)
  try {
    const res = await fetch(
      `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
      { signal: controller.signal },
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { contents } = await res.json()
    if (!contents) throw new Error('Empty response from proxy')
    const text = htmlToText(contents)
    if (text.length < 80) throw new Error('Very little text found — the page may require login or block scrapers.')
    return text
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out — the page took too long to respond. Try pasting the text directly instead.')
    }
    throw err
  } finally {
    clearTimeout(timer)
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
  const [urlVisible, setUrlVisible] = useState(false)
  const [urlValue, setUrlValue] = useState('')
  const [status, setStatus] = useState(null) // null | { type, msg }
  const fileRef = useRef(null)

  async function handlePDF(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setStatus({ type: 'loading', msg: `Reading ${file.name}…` })
    try {
      const { text, pages } = await extractPDFText(file)
      if (!text.trim()) throw new Error('No readable text found — the PDF may be a scanned image.')
      onChange(text)
      setStatus({ type: 'ok', msg: `✓ Extracted from PDF (${pages} pages, ${text.length.toLocaleString()} chars)` })
    } catch (err) {
      setStatus({ type: 'err', msg: err.message })
    }
  }

  async function handleFetch() {
    const url = urlValue.trim()
    if (!url) return
    setStatus({ type: 'loading', msg: 'Fetching page…' })
    try {
      const text = await fetchURLText(url)
      onChange(text)
      setUrlVisible(false)
      setStatus({ type: 'ok', msg: `✓ Fetched from URL (${text.length.toLocaleString()} chars)` })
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
          {title}
        </label>

        <div className="flex items-center gap-1.5">
          {/* PDF button */}
          <button
            onClick={() => { setUrlVisible(false); fileRef.current?.click() }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all hover:opacity-80"
            style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
            title="Upload a PDF file"
          >
            <Paperclip className="w-3 h-3" />
            Upload PDF
          </button>

          {/* URL button */}
          <button
            onClick={() => setUrlVisible(v => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all hover:opacity-80"
            style={urlVisible
              ? { background: '#dbeafe', color: '#1e40af', border: '1px solid #bfdbfe' }
              : { background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }
            }
            title="Fetch from a URL"
          >
            <Link2 className="w-3 h-3" />
            From URL
          </button>

          {/* Clear */}
          {value && (
            <button
              onClick={() => { onChange(''); setStatus(null) }}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-all hover:opacity-80"
              style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
              title="Clear text"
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
            placeholder="https://careers.example.com/job/…  or  linkedin.com/in/yourname"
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
            {status?.type === 'loading' ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Fetch →'}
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
        placeholder={placeholder}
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
        {value.length > 0 ? `${value.length.toLocaleString()} chars` : 'empty'}
      </p>
    </div>
  )
}

// ─── Analysis prompt ─────────────────────────────────────────────────────────

const ANALYSIS_PROMPT = (jd, resume, candidateName) => `You are an expert career coach and talent analyst. Analyze the following job description against this candidate's resume and produce a detailed, structured JSON assessment.

CANDIDATE NAME: ${candidateName || 'Candidate'}

JOB DESCRIPTION:
${jd}

RESUME:
${resume}

Produce a JSON object matching EXACTLY this structure (no markdown, just raw JSON):

{
  "id": "auto_[timestamp]",
  "metadata": {
    "jobTitle": "<exact job title from JD>",
    "company": "<company name>",
    "jobNumber": "",
    "location": "<location from JD>",
    "worksite": "<worksite info>",
    "postedDate": "",
    "candidateName": "${candidateName || 'Candidate'}",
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

// ─── Main component ───────────────────────────────────────────────────────────

export default function NewAnalysisView({ onAnalysisCreated }) {
  const [jd, setJd] = useState('')
  const [resume, setResume] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('anthropic_api_key') || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')

  function saveApiKey(key) {
    setApiKey(key)
    localStorage.setItem('anthropic_api_key', key)
  }

  async function runAnalysis() {
    if (!jd.trim() || !resume.trim()) {
      setError('Both fields are required — provide a job description and a resume.')
      return
    }
    if (!IS_LOCAL && !apiKey.trim()) {
      setError('Enter your Anthropic API key to run the analysis.')
      return
    }
    setLoading(true)
    setError('')
    setProgress('Sending to Claude for analysis…')

    try {
      let content

      if (IS_LOCAL) {
        // ── Local dev: backend proxy via Claude Code OAuth ──
        setProgress('Analyzing via Claude Code session…')
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            job_description: jd,
            resume_text: resume,
            candidate_name: candidateName || 'Candidate',
          }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.detail || `Backend error ${response.status}`)
        }
        setProgress('Parsing results…')
        const parsed = await response.json()
        parsed.id = `analysis_${Date.now()}`
        onAnalysisCreated(parsed)
        return
      }

      // ── Production: direct Anthropic API ──
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 8192,
          messages: [{ role: 'user', content: ANALYSIS_PROMPT(jd, resume, candidateName) }],
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.error?.message || 'API request failed')
      }

      setProgress('Parsing results…')
      const data = await response.json()
      content = data.content[0]?.text || ''

      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) throw new Error('No structured data in response — please try again.')
      const parsed = JSON.parse(jsonMatch[0])
      parsed.id = `analysis_${Date.now()}`
      onAnalysisCreated(parsed)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      setProgress('')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-5">

      {/* Page title */}
      <div>
        <h1 style={{ fontFamily: 'Caveat, cursive', fontSize: '30px', color: 'var(--text-primary)', fontWeight: 700 }}>
          New Job Analysis
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Provide the job description and resume — paste text, upload a PDF, or fetch from a URL.
        </p>
      </div>

      {/* API key + name row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {IS_LOCAL ? (
          <div style={{ ...paperCard, borderColor: '#bbf7d0' }} className="p-4 flex items-center gap-3">
            <span className="text-lg">✓</span>
            <div>
              <p className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: '#14532d' }}>
                Claude Code OAuth
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#4ade80' }}>
                Using your Claude Code session — no API key needed
              </p>
            </div>
          </div>
        ) : (
          <div style={paperCard} className="p-4">
            <label
              className="block mb-2 font-bold"
              style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: 'var(--text-primary)' }}
            >
              🔑 Anthropic API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={e => saveApiKey(e.target.value)}
              placeholder="sk-ant-…"
              className="w-full text-sm focus:outline-none px-3 py-2 rounded-lg"
              style={inkInput}
            />
            <p className="text-xs mt-1.5" style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', color: 'var(--text-muted)' }}>
              Stored locally — sent only to Anthropic.
            </p>
          </div>
        )}

        <div style={paperCard} className="p-4">
          <label
            className="block mb-2 font-bold"
            style={{ fontFamily: 'Caveat, cursive', fontSize: '16px', color: 'var(--text-primary)' }}
          >
            <User className="w-4 h-4 inline mr-1 opacity-60" />
            Candidate Name
          </label>
          <input
            type="text"
            value={candidateName}
            onChange={e => setCandidateName(e.target.value)}
            placeholder="e.g. Jane Smith"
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
          title="Resume / LinkedIn"
          icon={User}
          value={resume}
          onChange={setResume}
          placeholder="Paste your resume or LinkedIn profile text — work history, skills, certifications, achievements…
Or upload your resume PDF or fetch from your LinkedIn / personal website URL."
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
            : '✦ Generate Analysis'
          }
        </button>
        {!loading && (jd.trim() && resume.trim()) && (
          <p className="text-xs italic" style={{ color: 'var(--text-muted)', fontFamily: 'Caveat, cursive', fontSize: '14px' }}>
            ~30–60 seconds · uses Claude Sonnet
          </p>
        )}
      </div>

      <p className="text-xs" style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', color: 'var(--text-muted)' }}>
        Note: URL fetching works best on public job postings. Pages behind login (e.g. LinkedIn sign-in wall) may return limited content — use PDF upload or paste for those.
      </p>
    </div>
  )
}
