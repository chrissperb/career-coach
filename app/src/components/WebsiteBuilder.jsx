import { useState, useRef, useMemo } from 'react'
import { X, Loader2, Download, Sparkles, Globe, AlertCircle, Image as ImageIcon, Link2, Wand2, ExternalLink } from 'lucide-react'
import { buildWebsite, buildBespokeWebsite, QuotaError } from '../lib/api.js'
import { track } from '../lib/analytics.js'
import StartingBlock from './StartingBlock.jsx'
import { fetchURLText } from '../lib/fetchUrl.js'
import { extractPDFText } from '../lib/pdf.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'
import { TRIAL_URL } from '../config.js'
import { SITE_TEMPLATES, renderSite, withShareMeta } from '../lib/siteTemplates/index.js'

function analysisToJD(a) {
  if (a.sourceJD) return a.sourceJD
  const m = a.metadata || {}
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  return `${m.jobTitle || ''} at ${m.company || ''}\n\n${items.map(i => `- ${i.title}: ${i.description}`).join('\n')}`
}
function analysisToResume(a) {
  if (a.sourceResume) return a.sourceResume
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  return `Candidate: ${a.metadata?.candidateName || ''}\n\n${items.flatMap(i => (i.resumeExamples || []).map(e => `- ${e}`)).join('\n')}`
}

const sample = a => ({
  name: a.metadata?.candidateName || 'Your Name', headline: a.metadata?.jobTitle || 'Your Headline',
  tagline: 'A punchy one-liner about you appears here.', about: 'Your bio will appear here once you generate — tuned to how you want to be seen.',
  highlights: ['A quantified win', 'Another standout result'], experience: [{ company: 'Most Recent Co.', role: a.metadata?.jobTitle || 'Your Role', dates: '20XX–Now', summary: 'What you did and the impact.' }],
  projects: [{ name: 'A project', blurb: 'What it was and why it mattered.' }], skills: ['Skill', 'Skill', 'Skill'],
  education: [{ school: 'Your University', degree: 'Your Degree', year: '20XX' }], contact: { email: 'you@email.com', location: 'City' }, links: [{ label: 'LinkedIn', url: '#' }],
})

const field = { background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px', color: 'var(--text-primary)', outline: 'none' }

export default function WebsiteBuilder({ analysis, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canBuild = hasKey || !!TRIAL_URL

  const [uploadedText, setUploadedText] = useState('')
  const [uploads, setUploads] = useState([])
  const [linkedin, setLinkedin] = useState('')
  const [referenceUrl, setReferenceUrl] = useState('')
  const [template, setTemplate] = useState('coder') // theme id | 'bespoke'
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [site, setSite] = useState(null)            // content JSON (themed path)
  const [bespokeHtml, setBespokeHtml] = useState('') // full HTML (AI-designed path)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const photoRef = useRef(null)

  const jd = useMemo(() => analysisToJD(analysis), [analysis])

  async function onFiles(e) {
    const files = [...(e.target.files || [])].slice(0, 3 - uploads.length); e.target.value = ''
    for (const f of files) {
      try { const { text } = await extractPDFText(f); setUploadedText(p => `${p}\n\n${text}`.trim()); setUploads(p => [...p, { name: f.name }]) }
      catch { setError(t('Could not read {file}.', { file: f.name })) }
    }
  }
  function onPhoto(e) { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => setPhoto(r.result); r.readAsDataURL(f) }

  const bespoke = template === 'bespoke'
  const candidateName = analysis.metadata?.candidateName
  const siteSlug = (candidateName || 'you').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'you'

  async function generate() {
    if (!canBuild) { onOpenSettings?.(); return }
    setLoading(true); setError('')
    try {
      const resumeText = uploadedText.trim() || analysisToResume(analysis)
      const links = linkedin.trim() ? [linkedin.trim()] : []
      if (bespoke) {
        // The reference can be a URL (we fetch it) or a free-text idea (used as-is).
        // Best-effort: a fetch failure shouldn't block generation.
        let reference = ''
        const ref = referenceUrl.trim()
        if (ref) {
          if (/^https?:\/\//i.test(ref)) { try { reference = await fetchURLText(ref) } catch { /* continue without */ } }
          else reference = ref
        }
        setBespokeHtml(await buildBespokeWebsite({ resumeText, jd, candidateName, links, reference }))
        track('website_built', { template, bespoke, hasReference: !!reference })
      } else {
        setSite(await buildWebsite({ resumeText, jd, candidateName, links }))
        track('website_built', { template, bespoke, hasReference: false })
      }
    } catch (err) {
      setError(err instanceof QuotaError ? `${err.message} ${t('Add your own API key in Settings for unlimited.')}` : err.message)
      if (err instanceof QuotaError) onOpenSettings?.()
    } finally { setLoading(false) }
  }

  // Bespoke shows the AI-authored HTML directly; themed paths render a template
  // (real content once generated, a labelled sample beforehand).
  const built = bespoke ? !!bespokeHtml : !!site
  const html = useMemo(() => {
    if (bespoke) return bespokeHtml
      ? withShareMeta(bespokeHtml, { name: candidateName, headline: analysis.metadata?.jobTitle })
      : renderSite('executive', sample(analysis), { photo })
    return renderSite(template, site || sample(analysis), { photo })
  }, [bespoke, bespokeHtml, template, site, photo, analysis, candidateName])

  function download() {
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${((bespoke ? candidateName : site?.name) || 'website').replace(/\s+/g, '-').toLowerCase()}.html`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden" style={{ background: 'var(--bg-page)' }}>
      <div className="flex items-center justify-between px-5 py-3 shrink-0" style={{ borderBottom: '1px solid var(--border-card)' }}>
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5" style={{ color: '#92400e' }} />
          <span className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '22px', color: 'var(--text-primary)' }}>{t('Website Builder')}</span>
        </div>
        {onClose && (
          <button onClick={onClose} aria-label={t('Close')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}><X className="w-4 h-4" /></button>
        )}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        <div className="overflow-y-auto p-5 space-y-4" style={{ borderRight: '1px solid var(--border-card)' }}>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Style')}</label>
            <div className="grid grid-cols-2 gap-1.5">
              {SITE_TEMPLATES.map(tpl => {
                const active = template === tpl.id
                return (
                  <button key={tpl.id} onClick={() => setTemplate(tpl.id)} className="text-left px-3 py-2 rounded-md transition-all"
                    style={active ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-input)' }}>
                    <div className="text-sm font-semibold">{tpl.name}</div>
                    <div className="text-[11px]" style={{ opacity: 0.75 }}>{tpl.desc}</div>
                  </button>
                )
              })}
            </div>
            {/* "Based on a true story": a one-off AI-designed site, optionally guided
                by a site or idea the candidate likes (frontend-design quality). */}
            <button onClick={() => setTemplate('bespoke')} className="mt-1.5 w-full text-left px-3 py-2.5 rounded-md transition-all flex items-center gap-2.5"
              style={bespoke ? { background: '#4338ca', color: '#eef2ff' } : { background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-input)' }}>
              <Wand2 className="w-4 h-4 shrink-0" />
              <span>
                <span className="text-sm font-semibold block">{t('Based on a true story')}</span>
                <span className="text-[11px]" style={{ opacity: 0.8 }}>{t('A custom design from a site or idea you like')}</span>
              </span>
            </button>
            {bespoke && (
              <div className="mt-2">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Link2 className="w-3.5 h-3.5" /> {t('Reference site or idea')}
                </label>
                <input value={referenceUrl} onChange={e => setReferenceUrl(e.target.value)} placeholder={t('A site you like, or describe the vibe…')} className="w-full text-sm px-3 py-2" style={field} />
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>{t('Paste a URL we’ll read, or just describe the look — your facts, its vibe. Leave blank for a fresh design.')}</p>
              </div>
            )}
          </div>

          {/* Photo — sits right under the style picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Photo')}</label>
            <div className="flex items-center gap-2">
              <button onClick={() => setPhoto(null)} className="px-3 py-1.5 rounded-md text-xs font-medium" style={!photo ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>{t('No photo')}</button>
              <button onClick={() => photoRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium" style={photo ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>
                <ImageIcon className="w-3.5 h-3.5" /> {photo ? t('Photo added') : t('Add photo')}
              </button>
              <input ref={photoRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
            </div>
          </div>

          {/* Starting Block — source material + links, last before Generate */}
          <StartingBlock
            uploads={uploads}
            fileRef={fileRef}
            onFiles={onFiles}
            onPickSaved={(text, rec) => { setUploadedText(text); setUploads([{ name: rec.name }]) }}
            linkedin={linkedin}
            setLinkedin={setLinkedin}
          />

          {error && <p className="text-xs flex items-center gap-1.5" style={{ color: '#b91c1c' }}><AlertCircle className="w-3.5 h-3.5" /> {error}</p>}

          <button onClick={generate} disabled={loading} className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold disabled:opacity-50" style={{ background: '#92400e', color: '#fef9ec', fontFamily: 'Caveat, cursive', fontSize: '17px' }}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('Building your site…')}</> : <><Sparkles className="w-4 h-4" /> {built ? t('Regenerate') : t('Generate website')}</>}
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex flex-col" style={{ background: 'var(--bg-page-dot)' }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{built ? t('Preview') : t('Draft preview — generate to create your site')}</span>
            {built && <button onClick={download} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold" style={{ background: '#15803d', color: '#fff' }}><Download className="w-3.5 h-3.5" /> {t('Download .html')}</button>}
          </div>
          <iframe title="site-preview" srcDoc={html} className="w-full flex-1 rounded bg-white" style={{ minHeight: '62vh', border: '1px solid var(--border-card)', opacity: built ? 1 : 0.85 }} />

          {built && (
            <a href="https://app.netlify.com/drop" target="_blank" rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all hover:opacity-90"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
              <ExternalLink className="w-4 h-4" /> {t('Customize & publish {name}.netlify.app for free', { name: siteSlug })}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
