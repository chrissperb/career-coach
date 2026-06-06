import { useState, useRef, useMemo } from 'react'
import { X, Upload, Loader2, Download, Sparkles, FileText, AlertCircle, Image as ImageIcon } from 'lucide-react'
import { buildResume, QuotaError } from '../lib/api.js'
import { extractPDFText } from '../lib/pdf.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'
import { TRIAL_URL } from '../config.js'
import { render as renderDesigned, PALETTE_OPTIONS } from '../lib/resumeTemplates/designed.js'
import { render as renderAts } from '../lib/resumeTemplates/atsClean.js'

// Build a JD string from an analysis when the original wasn't stored.
function analysisToJD(a) {
  if (a.sourceJD) return a.sourceJD
  const m = a.metadata || {}
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  return `${m.jobTitle || ''} at ${m.company || ''}\n\n${items.map(i => `- ${i.title}: ${i.description}`).join('\n')}`
}

// Fallback source text from analysis evidence when no resume text is stored.
function analysisToResume(a) {
  if (a.sourceResume) return a.sourceResume
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  const lines = items.flatMap(i => (i.resumeExamples || []).map(e => `- ${e}`))
  return `Candidate: ${a.metadata?.candidateName || ''}\n\nEvidence from prior analysis:\n${lines.join('\n')}`
}

const field = {
  background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px',
  color: 'var(--text-primary)', outline: 'none',
}

export default function ResumeBuilder({ analysis, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canBuild = hasKey || !!TRIAL_URL

  const [sourceText, setSourceText] = useState(() => analysisToResume(analysis))
  const [uploads, setUploads] = useState([]) // {name}
  const [linkedin, setLinkedin] = useState('')
  const [layout, setLayout] = useState('designed') // 'designed' | 'ats'
  const [palette, setPalette] = useState('blue')
  const [photo, setPhoto] = useState(null) // data URL
  const [length, setLength] = useState(1)
  const [loading, setLoading] = useState(false)
  const [resume, setResume] = useState(null)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const photoRef = useRef(null)

  const jd = useMemo(() => analysisToJD(analysis), [analysis])

  async function onFiles(e) {
    const files = [...(e.target.files || [])].slice(0, 3 - uploads.length)
    e.target.value = ''
    for (const f of files) {
      try {
        const { text } = await extractPDFText(f)
        setSourceText(prev => `${prev}\n\n--- ${f.name} ---\n${text}`.trim())
        setUploads(prev => [...prev, { name: f.name }])
      } catch {
        setError(t('Could not read {file}.', { file: f.name }))
      }
    }
  }

  function onPhoto(e) {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => setPhoto(reader.result)
    reader.readAsDataURL(f)
  }

  async function generate() {
    if (!canBuild) { onOpenSettings?.(); return }
    if (!sourceText.trim()) { setError(t('Add a résumé to use as the basis (paste or upload).')); return }
    setLoading(true); setError('')
    try {
      const links = linkedin.trim() ? [linkedin.trim()] : []
      const result = await buildResume({ resumeText: sourceText, jd, length, candidateName: analysis.metadata?.candidateName, links })
      setResume(result)
    } catch (err) {
      setError(err instanceof QuotaError ? `${err.message} ${t('Add your own API key in Settings for unlimited.')}` : err.message)
      if (err instanceof QuotaError) onOpenSettings?.()
    } finally { setLoading(false) }
  }

  const html = useMemo(() => {
    if (!resume) return ''
    return layout === 'ats' ? renderAts(resume) : renderDesigned(resume, { palette, photo })
  }, [resume, layout, palette, photo])

  function download() {
    if (!html) return
    const w = window.open('', '_blank')
    if (!w) { setError(t('Allow pop-ups to download the PDF.')); return }
    w.document.write(html); w.document.close()
    setTimeout(() => { try { w.focus(); w.print() } catch {} }, 500)
  }

  const Opt = ({ active, onClick, children }) => (
    <button onClick={onClick} className="px-3 py-1.5 rounded-md text-xs font-medium transition-all"
      style={active ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>
      {children}
    </button>
  )

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden" style={{ background: 'var(--bg-page)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 shrink-0" style={{ borderBottom: '1px solid var(--border-card)' }}>
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5" style={{ color: '#92400e' }} />
          <span className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '22px', color: 'var(--text-primary)' }}>{t('ATS Résumé Builder')}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: '#fbbf24', color: '#2c1f14' }}>Pro</span>
        </div>
        <button onClick={onClose} aria-label={t('Close')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}>
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        {/* Controls */}
        <div className="overflow-y-auto p-5 space-y-4" style={{ borderRight: '1px solid var(--border-card)' }}>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t('Tailors a résumé to')} <strong style={{ color: 'var(--text-primary)' }}>{analysis.metadata?.jobTitle}</strong> {t('at')} {analysis.metadata?.company}.
          </p>

          {/* Source */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Source résumé')}</label>
            <textarea value={sourceText} onChange={e => setSourceText(e.target.value)} rows={6}
              placeholder={t('Paste your résumé, or upload up to 3 files below.')}
              className="w-full text-sm p-2.5 resize-none" style={field} />
            <div className="flex items-center gap-2 mt-2">
              <button onClick={() => fileRef.current?.click()} disabled={uploads.length >= 3}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium disabled:opacity-40"
                style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
                <Upload className="w-3 h-3" /> {t('Upload PDF')} ({uploads.length}/3)
              </button>
              {uploads.map((u, i) => <span key={i} className="text-xs truncate max-w-[120px]" style={{ color: 'var(--text-muted)' }}>{u.name}</span>)}
              <input ref={fileRef} type="file" accept=".pdf,.txt" multiple onChange={onFiles} className="hidden" />
            </div>
          </div>

          {/* LinkedIn */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('LinkedIn URL')}</label>
            <input value={linkedin} onChange={e => setLinkedin(e.target.value)} placeholder="linkedin.com/in/you" className="w-full text-sm px-3 py-2" style={field} />
          </div>

          {/* Options */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Layout')}</label>
              <div className="flex gap-1.5">
                <Opt active={layout === 'designed'} onClick={() => setLayout('designed')}>{t('Designed')}</Opt>
                <Opt active={layout === 'ats'} onClick={() => setLayout('ats')}>{t('ATS-clean')}</Opt>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Length')}</label>
              <div className="flex gap-1.5">
                <Opt active={length === 1} onClick={() => setLength(1)}>{t('1 page')}</Opt>
                <Opt active={length === 2} onClick={() => setLength(2)}>{t('2 pages')}</Opt>
              </div>
            </div>
          </div>

          {layout === 'designed' && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Background color')}</label>
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE_OPTIONS.map(p => <Opt key={p.id} active={palette === p.id} onClick={() => setPalette(p.id)}>{p.name}</Opt>)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Photo')}</label>
                <div className="flex items-center gap-2">
                  <Opt active={!photo} onClick={() => setPhoto(null)}>{t('No photo')}</Opt>
                  <button onClick={() => photoRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium" style={photo ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>
                    <ImageIcon className="w-3.5 h-3.5" /> {photo ? t('Photo added') : t('Add photo')}
                  </button>
                  <input ref={photoRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
                </div>
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>{t('Tip: photos & columns look great to recruiters but the ATS-clean layout parses best in application portals.')}</p>
              </div>
            </>
          )}

          {error && <p className="text-xs flex items-center gap-1.5" style={{ color: '#b91c1c' }}><AlertCircle className="w-3.5 h-3.5" /> {error}</p>}

          <button onClick={generate} disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all disabled:opacity-50"
            style={{ background: '#92400e', color: '#fef9ec', fontFamily: 'Caveat, cursive', fontSize: '17px' }}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('Writing your résumé…')}</> : <><Sparkles className="w-4 h-4" /> {resume ? t('Regenerate') : t('Generate résumé')}</>}
          </button>
        </div>

        {/* Preview */}
        <div className="overflow-y-auto p-5 flex flex-col" style={{ background: 'var(--bg-page-dot)' }}>
          {resume ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('Preview')}</span>
                <button onClick={download} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold" style={{ background: '#15803d', color: '#fff' }}>
                  <Download className="w-3.5 h-3.5" /> {t('Download PDF')}
                </button>
              </div>
              <iframe title="resume-preview" srcDoc={html} className="w-full flex-1 rounded bg-white" style={{ minHeight: '60vh', border: '1px solid var(--border-card)' }} />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-6">
              <FileText className="w-10 h-10" style={{ color: 'var(--text-muted)' }} />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t('Choose your options and generate — your tailored résumé preview appears here, ready to download as a selectable-text PDF.')}</p>
              {!canBuild && <button onClick={onOpenSettings} className="text-xs underline" style={{ color: '#92400e' }}>{t('Add your API key in Settings')}</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
