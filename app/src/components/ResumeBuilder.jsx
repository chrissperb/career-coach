import { useState, useRef, useMemo } from 'react'
import { X, Upload, Loader2, Download, Sparkles, FileText, AlertCircle, Image as ImageIcon, Check } from 'lucide-react'
import { buildResume, QuotaError } from '../lib/api.js'
import { track } from '../lib/analytics.js'
import { saveResume, resumeToText } from '../lib/resumes.js'
import SavedResumePicker from './SavedResumePicker.jsx'
import { extractPDFText } from '../lib/pdf.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'
import { TRIAL_URL } from '../config.js'
import { render as renderDesigned, PALETTE_OPTIONS } from '../lib/resumeTemplates/designed.js'
import { render as renderAts } from '../lib/resumeTemplates/atsClean.js'

// JD string from an analysis (uses stored source if present, else assembles from items).
function analysisToJD(a) {
  if (a.sourceJD) return a.sourceJD
  const m = a.metadata || {}
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  return `${m.jobTitle || ''} at ${m.company || ''}\n\n${items.map(i => `- ${i.title}: ${i.description}`).join('\n')}`
}

// Source résumé text: stored source if present, else assembled from analysis evidence.
function analysisToResume(a) {
  if (a.sourceResume) return a.sourceResume
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  const lines = items.flatMap(i => (i.resumeExamples || []).map(e => `- ${e}`))
  return `Candidate: ${a.metadata?.candidateName || ''}\n\nEvidence from prior analysis:\n${lines.join('\n')}`
}

// A relevant-but-placeholder résumé to show in the draft/sketch preview.
function sampleResume(a) {
  const m = a.metadata || {}
  const titles = [...(a.responsibilities || []), ...(a.requiredQualifications || [])].map(i => i.title).slice(0, 8)
  const ex = (a.responsibilities || []).flatMap(i => i.resumeExamples || []).slice(0, 4)
  return {
    name: m.candidateName || 'Your Name',
    title: m.jobTitle || 'Your Target Role',
    location: 'City, Country', email: 'you@email.com', phone: '+1 555 000 0000',
    links: [{ label: 'LinkedIn', url: 'linkedin.com/in/you' }],
    summary: 'Your tailored professional summary will appear here — a few sharp sentences positioning you for this exact role.',
    skills: titles.length ? titles : ['Skill one', 'Skill two', 'Skill three', 'Skill four', 'Skill five'],
    achievements: ex.length ? ex : ['A quantified achievement will appear here.', 'Another standout result will appear here.'],
    experience: [{
      company: 'Most Recent Company', role: m.jobTitle || 'Your Role', dates: '20XX – Present', location: 'City',
      bullets: ex.length ? ex.slice(0, 3) : ['Impact bullet with a metric will appear here.', 'Another impact bullet will appear here.'],
    }, {
      company: 'Previous Company', role: 'Earlier Role', dates: '20XX – 20XX', location: 'City',
      bullets: ['Earlier accomplishment will appear here.', 'Another earlier accomplishment will appear here.'],
    }],
    education: [{ school: 'Your University', degree: 'Your Degree', year: '20XX' }],
    certifications: ['Your certifications appear here'],
  }
}

// Make a rendered résumé look like a hand-drawn draft.
function sketchify(html) {
  const style = `<style>
    @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap');
    *{font-family:'Caveat',cursive !important;letter-spacing:.2px !important;}
    body{filter:saturate(.5) contrast(.96);}
    img.header-photo{filter:grayscale(1) opacity(.45);}
    .tag,.job,.cert-item,.section-label,.section-header,hr{border-style:dashed !important;}
    .draft-stamp{position:fixed;top:44%;left:50%;transform:translate(-50%,-50%) rotate(-16deg);
      font-family:'Caveat',cursive;font-size:70pt;font-weight:700;color:rgba(40,30,20,.12);white-space:nowrap;z-index:9999;}
  </style>`
  return html.replace('</head>', `${style}</head>`).replace('</body>', `<div class="draft-stamp">sample · sketch</div></body>`)
}

const field = {
  background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px',
  color: 'var(--text-primary)', outline: 'none',
}

export default function ResumeBuilder({ analysis, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canBuild = hasKey || !!TRIAL_URL

  const [uploadedText, setUploadedText] = useState('')
  const [uploads, setUploads] = useState([]) // {name}
  const [linkedin, setLinkedin] = useState('')
  const [layout, setLayout] = useState('designed') // 'designed' | 'ats'
  const [tailor, setTailor] = useState(true) // tailor hard to the selected role vs. general
  const [palette, setPalette] = useState('blue')
  const [photo, setPhoto] = useState(null) // data URL
  const [length, setLength] = useState(2)
  const [loading, setLoading] = useState(false)
  const [resume, setResume] = useState(null)
  const [savedToLibrary, setSavedToLibrary] = useState(false)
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
        setUploadedText(prev => `${prev}\n\n--- ${f.name} ---\n${text}`.trim())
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
    setLoading(true); setError('')
    try {
      const resumeText = uploadedText.trim() || analysisToResume(analysis)
      const links = linkedin.trim() ? [linkedin.trim()] : []
      const result = await buildResume({ resumeText, jd, length, tailor, candidateName: analysis.metadata?.candidateName, links })
      setResume(result)
      track('resume_built', { layout, length, tailor })
      // Keep the built résumé in the user's library so it can be re-applied to
      // other roles. Stable id per analysis → regenerating updates the same entry.
      try {
        const m = analysis.metadata || {}
        await saveResume({
          id: `rsm_built_${analysis.id}`,
          name: t('Tailored — {title}', { title: m.jobTitle || t('résumé') }) + (m.company ? ` · ${m.company}` : ''),
          text: resumeToText(result),
          source: 'builder',
          date: Date.now(),
        })
        setSavedToLibrary(true)
      } catch {}
    } catch (err) {
      setError(err instanceof QuotaError ? `${err.message} ${t('Add your own API key in Settings for unlimited.')}` : err.message)
      if (err instanceof QuotaError) onOpenSettings?.()
    } finally { setLoading(false) }
  }

  const renderHtml = r => (layout === 'ats' ? renderAts(r) : renderDesigned(r, { palette, photo }))
  const html = useMemo(() => (resume ? renderHtml(resume) : ''), [resume, layout, palette, photo])
  const sampleHtml = useMemo(() => sketchify(renderHtml(sampleResume(analysis))), [analysis, layout, palette, photo])

  function download() {
    if (!html) return
    const w = window.open('', '_blank')
    if (!w) { setError(t('Allow pop-ups to download the PDF.')); return }
    w.document.write(html); w.document.close()
    // Auto-fit: after layout settles, measure the rendered height and gently zoom
    // down so the résumé lands within the chosen page count (1 or 2). We only ever
    // shrink — never enlarge — and stop at a readable floor so it never looks tiny.
    setTimeout(() => {
      try {
        // Approx usable px per US-Letter page at 96dpi (ATS has .42in margins;
        // the designed layout is full-bleed with internal padding).
        const pagePx = layout === 'ats' ? 975 : 1015
        const contentH = w.document.body.scrollHeight
        if (contentH > 0) {
          const fit = Math.max(0.6, Math.min(1, (length * pagePx) / contentH))
          if (fit < 0.999) w.document.body.style.zoom = String(fit)
        }
      } catch {}
      try { w.focus(); w.print() } catch {}
    }, 500)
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
          <span className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '22px', color: 'var(--text-primary)' }}>{t('Resume Builder')}</span>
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
          <div style={{ ...field, padding: '12px' }}>
            <div className="flex items-center gap-2 mb-1.5">
              <FileText className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {uploads.length ? t('Using uploaded résumé') : t('Using this analysis')}
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('Pick another analysis from the menu at the top, or upload a résumé to use as the basis instead.')}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <SavedResumePicker onPick={(text, rec) => { setUploadedText(text); setUploads([{ name: rec.name }]) }} />
              <button onClick={() => fileRef.current?.click()} disabled={uploads.length >= 3}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium disabled:opacity-40"
                style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
                <Upload className="w-3 h-3" /> {t('Upload résumé')} ({uploads.length}/3)
              </button>
              {uploads.map((u, i) => <span key={i} className="text-xs truncate max-w-[130px]" style={{ color: 'var(--text-muted)' }}>{u.name}</span>)}
              {uploads.length > 0 && (
                <button onClick={() => { setUploads([]); setUploadedText('') }} className="text-xs underline" style={{ color: 'var(--text-muted)' }}>{t('clear')}</button>
              )}
              <input ref={fileRef} type="file" accept=".pdf,.txt" multiple onChange={onFiles} className="hidden" />
            </div>
          </div>

          {/* LinkedIn */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('LinkedIn URL')}</label>
            <input value={linkedin} onChange={e => setLinkedin(e.target.value)} placeholder="linkedin.com/in/you" className="w-full text-sm px-3 py-2" style={field} />
          </div>

          {/* Tailoring emphasis */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Tailoring')}</label>
            <div className="flex gap-1.5">
              <Opt active={tailor} onClick={() => setTailor(true)}>{t('Tailor to this role')}</Opt>
              <Opt active={!tailor} onClick={() => setTailor(false)}>{t('General')}</Opt>
            </div>
            <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
              {tailor
                ? t('Mirrors the job’s keywords and leads with the most relevant experience.')
                : t('A strong all-purpose résumé, not aimed at any one posting.')}
            </p>
          </div>

          {/* Layout + Length */}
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
                  {PALETTE_OPTIONS.map(p => {
                    const active = palette === p.id
                    return (
                      <button key={p.id} onClick={() => setPalette(p.id)}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold transition-all"
                        style={{ background: p.swatch, color: '#fff', opacity: active ? 1 : 0.5, outline: active ? '2px solid var(--text-primary)' : '2px solid transparent', outlineOffset: '2px' }}>
                        {p.name}
                      </button>
                    )
                  })}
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
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
              {resume ? t('Preview') : t('Draft preview — generate to create your résumé')}
              {resume && savedToLibrary && (
                <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: '#15803d' }}>
                  <Check className="w-3 h-3" /> {t('Saved to your résumés')}
                </span>
              )}
            </span>
            {resume && (
              <button onClick={download} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold" style={{ background: '#15803d', color: '#fff' }}>
                <Download className="w-3.5 h-3.5" /> {t('Download PDF')}
              </button>
            )}
          </div>
          <iframe title="resume-preview" srcDoc={resume ? html : sampleHtml} className="w-full flex-1 rounded bg-white"
            style={{ minHeight: '62vh', border: '1px solid var(--border-card)', opacity: resume ? 1 : 0.96 }} />
          {!resume && !canBuild && (
            <button onClick={onOpenSettings} className="text-xs underline mt-3 self-center" style={{ color: '#92400e' }}>{t('Add your API key in Settings')}</button>
          )}
        </div>
      </div>
    </div>
  )
}
