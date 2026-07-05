import { useState, useEffect } from 'react'
import { FileText, Globe } from 'lucide-react'
import ResumeBuilder from './ResumeBuilder.jsx'
import WebsiteBuilder from './WebsiteBuilder.jsx'
import { loadResumes, syncResumes } from '../lib/resumes.js'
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

export default function BuilderView({ analysis, isSample, onOpenSettings }) {
  const { t } = useLang()
  const [tool, setTool] = useState('resume')
  const [saved, setSaved] = useState(() => loadResumes())

  // Starting Block material is lifted here and shared by both builders —
  // upload a résumé (or photo/LinkedIn) once and it follows you across tools.
  const [uploadedText, setUploadedText] = useState('')
  const [uploads, setUploads] = useState([])
  const [linkedin, setLinkedin] = useState('')
  const [photo, setPhoto] = useState(null)
  const [enhance, setEnhance] = useState(false)
  const shared = { uploadedText, setUploadedText, uploads, setUploads, linkedin, setLinkedin, photo, setPhoto, enhance, setEnhance }

  useEffect(() => { syncResumes().then(setSaved).catch(() => {}) }, [])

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
            {saved.slice(0, 6).map(r => (
              <button key={r.id} onClick={() => setTool('resume')}
                className="flex items-center gap-2 w-full text-left hover:opacity-90"
                style={{ padding: '9px 10px', marginBottom: 6, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>
                <FileText style={{ width: 15, height: 15, color: 'var(--text-muted)', flexShrink: 0 }} />
                <span className="truncate">{r.name}</span>
              </button>
            ))}
          </>
        )}
      </aside>

      {/* Main — the existing builder panel (config-options + live preview).
          Both builders stay mounted; switching hides one, so choices and
          generated output persist instead of starting over. */}
      <main className="flex-1 min-w-0 min-h-[70vh] sm:min-h-0">
        <div className="h-full" style={{ display: tool === 'resume' ? undefined : 'none' }}>
          <ResumeBuilder analysis={analysis} isSample={isSample} shared={shared} onOpenSettings={onOpenSettings} />
        </div>
        <div className="h-full" style={{ display: tool === 'website' ? undefined : 'none' }}>
          <WebsiteBuilder analysis={analysis} isSample={isSample} shared={shared} onOpenSettings={onOpenSettings} />
        </div>
      </main>
    </div>
  )
}
