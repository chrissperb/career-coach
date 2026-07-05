import { useState, useRef, useMemo, useEffect } from 'react'
import { X, Loader2, Download, Sparkles, Globe, AlertCircle, Image as ImageIcon, Link2, Wand2, ExternalLink } from 'lucide-react'
import { buildWebsite, buildBespokeWebsite, QuotaError } from '../lib/api.js'
import { track } from '../lib/analytics.js'
import StartingBlock, { useLiftedState } from './StartingBlock.jsx'
import { fetchURLText } from '../lib/fetchUrl.js'
import { extractPDFText } from '../lib/pdf.js'
import { enhancePhoto } from '../lib/photoEnhance.js'
import { useSettings } from '../settings.jsx'
import { useAuth } from '../auth.jsx'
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

// Placeholder copy runs through t() so the preview follows the app language.
const sample = (a, previewName, t) => ({
  name: previewName || a.metadata?.candidateName || t('Your Name'), headline: a.metadata?.jobTitle || t('Your Headline'),
  tagline: t('A punchy one-liner about you appears here.'), about: t('Your bio will appear here once you generate — tuned to how you want to be seen.'),
  highlights: [t('A quantified win'), t('Another standout result')], experience: [{ company: t('Most Recent Co.'), role: a.metadata?.jobTitle || t('Your Role'), dates: t('20XX–Now'), summary: t('What you did and the impact.') }],
  projects: [{ name: t('A project'), blurb: t('What it was and why it mattered.') }], skills: [t('Skill'), t('Skill'), t('Skill')],
  education: [{ school: t('Your University'), degree: t('Your Degree'), year: '20XX' }], contact: { email: t('you@email.com'), location: t('City') }, links: [{ label: 'LinkedIn', url: '#' }],
})

const field = { background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px', color: 'var(--text-primary)', outline: 'none' }

// Bespoke pre-generation preview: a blank "open canvas" that signals the site
// will be designed from the reference URL / idea the user provides.
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
function openCanvas(ref = '', t = s => s) {
  const r = (ref || '').trim()
  const isUrl = /^https?:\/\//i.test(r)
  const hint = r
    ? `${t('Designing from your reference:')}<br><span class="ref">${escHtml(r.length > 80 ? r.slice(0, 79) + '…' : r)}</span>`
    : t('Share a site you like or describe the vibe in the box, and we’ll design one from scratch.')
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Inter:wght@300;400;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:28px;font-family:'Inter',system-ui,sans-serif;
  background:#fbfbfd;background-image:radial-gradient(#e6e6ef 1.1px,transparent 1.1px);background-size:22px 22px;color:#2b2b3a}
.frame{width:100%;max-width:560px;text-align:center;border:2px dashed #c4c4d6;border-radius:20px;padding:54px 34px;background:rgba(255,255,255,.7);
  position:relative;overflow:hidden}
.frame::before{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(99,91,255,.06) 50%,transparent 70%);
  animation:shine 3.2s ease-in-out infinite}
@keyframes shine{0%{transform:translateX(-60%)}100%{transform:translateX(60%)}}
.badge{width:64px;height:64px;border-radius:18px;margin:0 auto 18px;display:flex;align-items:center;justify-content:center;font-size:30px;
  background:#eef0ff;border:1px solid #d9ddff;box-shadow:0 8px 24px rgba(67,56,202,.14)}
h1{font-family:'Caveat',cursive;font-size:42px;line-height:1;color:#4338ca;margin-bottom:8px}
.sub{font-size:15px;line-height:1.6;color:#5b5b6e;max-width:420px;margin:0 auto 18px}
.hint{font-size:13.5px;color:#6c6c80;line-height:1.6}
.ref{display:inline-block;margin-top:6px;font-weight:600;color:#4338ca;word-break:break-all}
.tags{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:22px}
.tag{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#7a7a90;background:#f1f1f6;border:1px solid #e4e4ee;border-radius:999px;padding:5px 11px}
</style></head>
<body><div class="frame">
  <div class="badge">🪄</div>
  <h1>${t('Your open canvas')}</h1>
  <p class="sub">${isUrl ? t('“Based on a true story” designs a one-of-a-kind site, made for you from the site you shared.') : t('“Based on a true story” designs a one-of-a-kind site, made for you.')}</p>
  <p class="hint">${hint}</p>
  <div class="tags"><span class="tag">${t('Your facts')}</span><span class="tag">${t('Its vibe')}</span><span class="tag">${t('Hit generate')}</span></div>
</div></body></html>`
}

export default function WebsiteBuilder({ analysis, isSample, shared, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canBuild = hasKey || !!TRIAL_URL

  // Source material + photo are shared with the Résumé Builder when rendered
  // inside BuilderView (upload once, build both); local state otherwise.
  const [uploadedText, setUploadedText] = useLiftedState(shared?.uploadedText, shared?.setUploadedText, '')
  const [uploads, setUploads] = useLiftedState(shared?.uploads, shared?.setUploads, [])
  const [linkedin, setLinkedin] = useLiftedState(shared?.linkedin, shared?.setLinkedin, '')
  const [photo, setPhoto] = useLiftedState(shared?.photo, shared?.setPhoto, null)
  const [enhance, setEnhance] = useLiftedState(shared?.enhance, shared?.setEnhance, false)
  const [referenceUrl, setReferenceUrl] = useState('')
  const [template, setTemplate] = useState('coder') // theme id | 'bespoke'
  // Themed templates (Star Wars, GoT, F1) carry an in-chip variant toggle.
  const [variant, setVariant] = useState(null)
  const [loading, setLoading] = useState(false)
  const [site, setSite] = useState(null)            // content JSON (themed path)
  const [bespokeHtml, setBespokeHtml] = useState('') // full HTML (AI-designed path)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const photoRef = useRef(null)


  async function onFiles(e) {
    const input = e.target
    const files = [...(input.files || [])].slice(0, 3 - uploads.length)
    for (const f of files) {
      try {
        // .txt goes straight through; only real PDFs hit the PDF extractor.
        const isText = /\.(txt|md|text)$/i.test(f.name) || f.type.startsWith('text/')
        const isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf'
        if (!isText && !isPdf) {
          setError(t('{file} isn’t supported — upload a PDF or .txt file.', { file: f.name }))
          continue
        }
        const text = isText ? await f.text() : (await extractPDFText(f)).text
        // A scanned/image PDF "succeeds" with zero text — reject it loudly
        // instead of letting a contentless upload ride into generation.
        if (!text?.trim()) {
          setError(t('No readable text in {file} — scanned images can’t be used. Try an original PDF or a .txt export.', { file: f.name }))
          continue
        }
        setUploadedText(p => `${p}\n\n--- ${f.name} ---\n${text}`.trim())
        setUploads(p => [...p, { name: f.name }])
        setError('')
      } catch { setError(t('Could not read {file}.', { file: f.name })) }
    }
    // Safari revokes File handles the moment the input's value is cleared —
    // reset only after every read has finished, never before.
    input.value = ''
  }
  function onPhoto(e) {
    const input = e.target
    const f = input.files?.[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => setPhoto(r.result)
    r.onloadend = () => { input.value = '' } // reset after the read (Safari)
    r.readAsDataURL(f)
  }

  // Default to the chosen template's first variant (null if it has none).
  useEffect(() => {
    const tpl = SITE_TEMPLATES.find(x => x.id === template)
    setVariant(tpl?.variants?.[0]?.id || null)
  }, [template])

  const bespoke = template === 'bespoke'
  const candidateName = analysis.metadata?.candidateName
  // Preview identity: never show the sample candidate's name to a visitor —
  // use their account name once signed in, else a neutral placeholder.
  const { user } = useAuth()
  const authName = user?.user_metadata?.full_name || user?.user_metadata?.name || null
  const previewName = isSample ? (authName || t('<Candidate Name>')) : (candidateName || t('Your Name'))
  // Post-build surfaces (slug, share meta, filename) prefer the name the model
  // wrote into the site; the analysis' name only stands in when the material
  // came from the analysis itself (never for a user's own upload on the sample).
  const builtName = site?.name || (uploadedText.trim() || isSample ? '' : candidateName) || ''
  const siteSlug = (builtName || 'you').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'you'

  // "Enhance with AI": on-device headshot polish applied to preview + output.
  const [displayPhoto, setDisplayPhoto] = useState(photo)
  useEffect(() => {
    let alive = true
    if (photo && enhance) {
      enhancePhoto(photo)
        .then(p => { if (alive) setDisplayPhoto(p) })
        .catch(() => { if (alive) setDisplayPhoto(photo) })
    } else {
      setDisplayPhoto(photo)
    }
    return () => { alive = false }
  }, [photo, enhance])

  async function generate() {
    if (!canBuild) { onOpenSettings?.(); return }
    // The built-in sample can't be anyone's source material — without the
    // user's own résumé we'd generate the sample candidate's website for them.
    const ownMaterial = uploadedText.trim()
    if (isSample && !ownMaterial) {
      setError(t('Add your résumé first — upload a PDF or pick a saved one in the Starting Block. The sample job is just for browsing.'))
      return
    }
    setLoading(true); setError('')
    try {
      const resumeText = ownMaterial || analysisToResume(analysis)
      // When the user brought their own material, the model infers the name from
      // it — never stamp the analysis' candidate (for first-timers: the sample).
      const promptName = ownMaterial ? undefined : candidateName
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
        // Website content is built from the candidate's own material — never the
        // selected job. We do pass whether a photo exists so the design can build
        // a portrait spot around it (the actual photo is injected at render).
        setBespokeHtml(await buildBespokeWebsite({ resumeText, candidateName: promptName, links, reference, hasPhoto: !!photo }))
        track('website_built', { template, bespoke, hasReference: !!reference })
      } else {
        setSite(await buildWebsite({ resumeText, candidateName: promptName, links }))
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
    if (bespoke) {
      if (!bespokeHtml) return openCanvas(referenceUrl, t)
      // Swap the candidate's real headshot into the portrait slot the model left.
      const withPhoto = displayPhoto ? bespokeHtml.split('__CC_PHOTO__').join(displayPhoto) : bespokeHtml
      // Share meta stays job-agnostic — the site is about the person, not a role.
      return withShareMeta(withPhoto, { name: builtName })
    }
    return renderSite(template, site || sample(analysis, previewName, t), { photo: displayPhoto, variant })
  }, [bespoke, bespokeHtml, template, site, displayPhoto, variant, referenceUrl, analysis, previewName, builtName, t])

  function download() {
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${(builtName || 'website').replace(/\s+/g, '-').toLowerCase()}.html`; a.click()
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
            <div className="grid grid-cols-2 gap-1.5 items-start">
              {SITE_TEMPLATES.map(tpl => {
                const active = template === tpl.id
                return (
                  <div key={tpl.id} role="button" tabIndex={0} onClick={() => setTemplate(tpl.id)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTemplate(tpl.id) } }}
                    className="text-left px-3 py-2 rounded-md transition-all cursor-pointer"
                    style={active ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-input)' }}>
                    <div className="text-sm font-semibold">{tpl.name}</div>
                    <div className="text-[11px]" style={{ opacity: 0.75 }}>{tpl.desc}</div>
                    {/* Variant toggle lives INSIDE the selected chip. */}
                    {active && tpl.variants && (
                      <div className="mt-2 flex flex-wrap gap-1" onClick={e => e.stopPropagation()}>
                        {tpl.variants.map(v => (
                          <button key={v.id} onClick={() => setVariant(v.id)}
                            className="px-2 py-1 rounded text-[11px] font-semibold transition-all"
                            style={variant === v.id
                              ? { background: v.on, color: '#fff' }
                              : { background: 'rgba(255,255,255,0.16)', color: '#fef9ec', border: '1px solid rgba(255,255,255,0.3)' }}>
                            {v.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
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
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setPhoto(null)} className="px-3 py-1.5 rounded-md text-xs font-medium" style={!photo ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>{t('No photo')}</button>
              <button onClick={() => photoRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium" style={photo ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>
                <ImageIcon className="w-3.5 h-3.5" /> {photo ? t('Photo added') : t('Add photo')}
              </button>
              {photo && (
                <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={enhance} onChange={e => setEnhance(e.target.checked)} style={{ accentColor: '#92400e' }} />
                  {t('Enhance with AI')}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>· {t('crop, lighting & sharpness')}</span>
                </label>
              )}
              <input ref={photoRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
            </div>
          </div>

          {/* Starting Block — source material + links, last before Generate */}
          <StartingBlock
            uploads={uploads}
            fileRef={fileRef}
            onFiles={onFiles}
            onPickSaved={(text, rec) => { setUploadedText(text); setUploads([{ name: rec.name }]) }}
            onClear={() => { setUploads([]); setUploadedText('') }}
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
