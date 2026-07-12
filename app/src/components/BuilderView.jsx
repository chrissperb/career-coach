import { useState, useEffect } from 'react'
import { FileText, Globe, Eye, Download, Trash2, X } from 'lucide-react'
import ResumeBuilder from './ResumeBuilder.jsx'
import WebsiteBuilder from './WebsiteBuilder.jsx'
import { loadResumes, syncResumes, removeResume, onResumesChanged, SOURCE_LABEL, fmtResumeDate } from '../lib/resumes.js'
import { renderResumeHtml, downloadResume } from '../lib/resumeDownload.js'
import { useLang } from '../i18n.jsx'

// Builder — résumé + website builders as their own module (decoupled from the
// per-role browse/prep loop; no "apply" tracking). Left rail switches the two
// builders + lists saved résumés; the existing builder panels keep their
// configure-options + live-preview identity.
// Recreates design_handoff_navigation_revamp/prototype/BuilderScreen.jsx.

const TOOLS = [
  { id: 'resume', label: 'Résumé Builder', Icon: FileText, tint: 'var(--data-amber)' },
  { id: 'website', label: 'Website Builder', Icon: Globe, tint: 'var(--data-green)' },
]

export default function BuilderView({ analysis, isSample, onOpenSettings, onRerunAnalysis }) {
  const { t } = useLang()
  const [tool, setTool] = useState('resume')
  const [saved, setSaved] = useState(() => loadResumes())
  const [viewing, setViewing] = useState(null) // a saved résumé record being previewed

  // Starting Block material is lifted here and shared by both builders —
  // upload a résumé (or photo/LinkedIn) once and it follows you across tools.
  const [uploadedText, setUploadedText] = useState('')
  const [uploads, setUploads] = useState([])
  const [linkedin, setLinkedin] = useState('')
  const [photo, setPhoto] = useState(null)
  const [enhance, setEnhance] = useState(false)
  const shared = { uploadedText, setUploadedText, uploads, setUploads, linkedin, setLinkedin, photo, setPhoto, enhance, setEnhance }

  // Sync once on mount, then stay live: any save/delete anywhere (the builder's
  // "Saved résumés" menu, New Analysis, a re-run) reflects here immediately.
  useEffect(() => { syncResumes().then(setSaved).catch(() => {}) }, [])
  useEffect(() => onResumesChanged(list => setSaved(list)), [])

  // Built résumés carry structured `data` → render + download as PDF. Older
  // upload/paste entries only have text → offer that as a .txt fallback.
  function downloadSaved(r) {
    if (r.data) { downloadResume(r.data, { layout: r.layout || 'designed', palette: r.palette || 'blue', length: 2 }); return }
    const blob = new Blob([r.text || ''], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(r.name || 'resume').replace(/[^\w.-]+/g, '_')}.txt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  async function deleteSaved(id) { setSaved(await removeResume(id)) }

  return (
    <div className="flex flex-col sm:flex-row sm:h-[calc(100vh-57px)]">
      {/* Left rail */}
      <aside
        className="w-full sm:w-[270px] shrink-0 sm:overflow-y-auto border-b sm:border-b-0 sm:border-r"
        style={{ borderColor: 'var(--border-card)', padding: '22px 18px' }}
      >
        <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
          <FileText style={{ width: 16, height: 16, color: 'var(--accent)' }} />
          <h2 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>{t('Builder')}</h2>
        </div>

        <div className="flex flex-col gap-2" style={{ marginBottom: 18 }} data-tour="builder-tools">
          {TOOLS.map(({ id, label, Icon, tint }) => {
            const on = tool === id
            return (
              <button key={id} onClick={() => setTool(id)}
                className="flex items-center gap-2.5 w-full text-left transition-all hover:opacity-95"
                style={{
                  padding: '11px 13px', borderRadius: 'var(--radius-md)',
                  border: `1px solid ${on ? 'var(--accent)' : 'var(--border-card)'}`,
                  background: on ? 'var(--surface-tint)' : 'var(--surface-card)',
                  color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
                }}>
                <span className="flex items-center justify-center shrink-0" style={{ width: 30, height: 30, borderRadius: 'var(--radius-sm)', background: `color-mix(in srgb, ${tint} 18%, transparent)`, color: tint }}>
                  <Icon style={{ width: 17, height: 17 }} />
                </span>
                {t(label)}
              </button>
            )
          })}
        </div>

        {saved.length > 0 && (
          <>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 8px' }}>{t('Saved résumés')}</p>
            {saved.slice(0, 8).map(r => (
              <div key={r.id}
                className="group flex items-center gap-1.5"
                style={{ padding: '8px 8px 8px 10px', marginBottom: 6, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)' }}>
                <FileText style={{ width: 15, height: 15, color: 'var(--text-muted)', flexShrink: 0 }} />
                <button onClick={() => setViewing(r)} className="flex-1 min-w-0 text-left" title={t('View')}>
                  <span className="block truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{r.name}</span>
                  <span className="block truncate" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    {t(SOURCE_LABEL[r.source] || 'Saved')} · {fmtResumeDate(r.date)}
                  </span>
                </button>
                {/* View / Download / Delete — appear on hover (always visible on touch) */}
                <div className="flex items-center gap-0.5 shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setViewing(r)} title={t('View')} className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                    <Eye style={{ width: 14, height: 14 }} />
                  </button>
                  <button onClick={() => downloadSaved(r)} title={t('Download')} className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" style={{ color: 'var(--data-green)' }}>
                    <Download style={{ width: 14, height: 14 }} />
                  </button>
                  <button onClick={() => deleteSaved(r.id)} title={t('Delete')} className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" style={{ color: '#b91c1c' }}>
                    <Trash2 style={{ width: 14, height: 14 }} />
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </aside>

      {/* Main — the existing builder panel (config-options + live preview).
          Both builders stay mounted; switching hides one, so choices and
          generated output persist instead of starting over. */}
      <main className="flex-1 min-w-0 min-h-[70vh] sm:min-h-0">
        <div className="h-full" style={{ display: tool === 'resume' ? undefined : 'none' }}>
          <ResumeBuilder analysis={analysis} isSample={isSample} shared={shared} onOpenSettings={onOpenSettings} onRerunAnalysis={onRerunAnalysis} />
        </div>
        <div className="h-full" style={{ display: tool === 'website' ? undefined : 'none' }}>
          <WebsiteBuilder analysis={analysis} isSample={isSample} shared={shared} onOpenSettings={onOpenSettings} />
        </div>
      </main>

      {/* Saved-résumé viewer — renders the real designed/ATS layout when the
          entry has structured data; falls back to its captured text otherwise. */}
      {viewing && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ background: 'rgba(10,7,4,0.6)', backdropFilter: 'blur(2px)' }} onClick={() => setViewing(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full flex flex-col overflow-hidden"
            style={{ maxWidth: 820, maxHeight: '90vh', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', boxShadow: '0 12px 40px rgba(0,0,0,0.35)' }}>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 shrink-0" style={{ borderBottom: '1px solid var(--border-card)' }}>
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{viewing.name}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => downloadSaved(viewing)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold" style={{ background: '#15803d', color: '#fff' }}>
                  <Download className="w-3.5 h-3.5" /> {t('Download')}
                </button>
                <button onClick={() => setViewing(null)} aria-label={t('Close')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden" style={{ background: 'var(--bg-page-dot)' }}>
              {viewing.data
                ? <iframe title="saved-resume" srcDoc={renderResumeHtml(viewing.data, { layout: viewing.layout || 'designed', palette: viewing.palette || 'blue' })} className="w-full h-full bg-white" style={{ border: 0, minHeight: '70vh' }} />
                : <pre className="whitespace-pre-wrap text-sm leading-relaxed p-5 overflow-y-auto h-full" style={{ color: 'var(--text-secondary)', fontFamily: 'inherit' }}>{viewing.text}</pre>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
