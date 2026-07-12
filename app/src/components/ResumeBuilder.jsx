import { useState, useRef, useMemo, useEffect } from 'react'
import { X, Loader2, Download, Sparkles, FileText, AlertCircle, Image as ImageIcon, Check, RefreshCw } from 'lucide-react'
import { buildResume, analyze, QuotaError } from '../lib/api.js'
import { track } from '../lib/analytics.js'
import { saveResume, resumeToText } from '../lib/resumes.js'
import StartingBlock, { useLiftedState } from './StartingBlock.jsx'
import { extractPDFText } from '../lib/pdf.js'
import { enhancePhoto } from '../lib/photoEnhance.js'
import { useSettings } from '../settings.jsx'
import { useAuth } from '../auth.jsx'
import { useLang } from '../i18n.jsx'
import { TRIAL_URL } from '../config.js'
import { render as renderDesigned, PALETTE_OPTIONS } from '../lib/resumeTemplates/designed.js'
import { render as renderAts } from '../lib/resumeTemplates/atsClean.js'
import { downloadResumeHtml } from '../lib/resumeDownload.js'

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

// A relevant-but-placeholder résumé to show in the draft/sketch preview. Mirrors
// the full designed template so the sketch reads like the real thing.
// Placeholder copy runs through t() so the preview follows the app language.
function sampleResume(a, previewName, t) {
  const m = a.metadata || {}
  const titles = [...(a.responsibilities || []), ...(a.requiredQualifications || [])].map(i => i.title).filter(Boolean).slice(0, 8)
  const ex = (a.responsibilities || []).flatMap(i => i.resumeExamples || []).slice(0, 5)
  return {
    name: previewName || m.candidateName || t('Your Name'),
    title: m.jobTitle || t('Your Target Role'),
    location: t('City, Country'), email: t('you@email.com'), phone: '+1 555 000 0000',
    links: [{ label: 'LinkedIn', url: t('linkedin.com/in/you') }],
    certChips: [t('Your'), t('Credentials'), t('Here')],
    summaryHeading: m.jobTitle ? `${t('OBJECTIVES')}: ${m.jobTitle}` : t('SUMMARY'),
    summary: t('Your tailored professional summary will appear here — a few sharp sentences positioning you for this exact role.'),
    keyProfessionalSkills: (titles.length ? titles.slice(0, 3) : [t('Skill area one'), t('Skill area two'), t('Skill area three')])
      .map(x => ({ label: x, text: t('A short paragraph of depth in this area will appear here.') })),
    keyActivities: [
      { label: t('Key activity area'), text: t('The kind of work and programs you drive will be described here.') },
      { label: t('Another activity area'), text: t('A second area of hands-on work will appear here.') },
    ],
    achievements: ex.length ? ex : [t('A quantified achievement will appear here.'), t('Another standout result will appear here.')],
    skillGroups: [{ category: t('Skills'), items: titles.length ? titles : [t('Skill one'), t('Skill two'), t('Skill three'), t('Skill four'), t('Skill five')] }],
    experience: [{
      company: t('Most Recent Company'), years: t('X years'), role: m.jobTitle || t('Your Role'), dates: t('20XX – Present'), location: t('City'),
      narrative: ex.length ? ex.slice(0, 2).join(' ') : t('A cohesive narrative of your scope, impact, and metrics in this role will appear here.'),
    }, {
      company: t('Previous Company'), years: t('X years'), role: t('Earlier Role'), dates: '20XX – 20XX', location: t('City'),
      narrative: t('An earlier chapter of your career, summarized here.'),
    }],
    education: [{ school: t('Your University'), degree: t('Your Degree'), year: '20XX' }],
    certifications: [{ name: t('Your certification'), issuer: t('Issuing body') }],
    languages: [{ name: t('Language'), level: t('Native') }],
  }
}

// Make a rendered résumé look like a hand-drawn draft.
function sketchify(html, stamp = 'sample · sketch') {
  const style = `<style>
    @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap');
    *{font-family:'Caveat',cursive !important;letter-spacing:.2px !important;}
    body{filter:saturate(.5) contrast(.96);}
    img.header-photo{filter:grayscale(1) opacity(.45);}
    .tag,.job,.cert-item,.section-label,.section-header,hr{border-style:dashed !important;}
    .draft-stamp{position:fixed;top:44%;left:50%;transform:translate(-50%,-50%) rotate(-16deg);
      font-family:'Caveat',cursive;font-size:70pt;font-weight:700;color:rgba(40,30,20,.12);white-space:nowrap;z-index:9999;}
  </style>`
  return html.replace('</head>', `${style}</head>`).replace('</body>', `<div class="draft-stamp">${stamp}</div></body>`)
}

export default function ResumeBuilder({ analysis, isSample, shared, onClose, onOpenSettings, onRerunAnalysis }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canBuild = hasKey || !!TRIAL_URL

  // Source material + photo are shared with the Website Builder when rendered
  // inside BuilderView (upload once, build both); local state otherwise.
  const [uploadedText, setUploadedText] = useLiftedState(shared?.uploadedText, shared?.setUploadedText, '')
  const [uploads, setUploads] = useLiftedState(shared?.uploads, shared?.setUploads, []) // {name}
  const [linkedin, setLinkedin] = useLiftedState(shared?.linkedin, shared?.setLinkedin, '')
  const [photo, setPhoto] = useLiftedState(shared?.photo, shared?.setPhoto, null) // data URL
  const [enhance, setEnhance] = useLiftedState(shared?.enhance, shared?.setEnhance, false)
  const [layout, setLayout] = useState('designed') // 'designed' | 'ats'
  const [tailor, setTailor] = useState(false) // general by default; opt in to role-tailoring
  const [palette, setPalette] = useState('blue')
  const [length, setLength] = useState(2)
  const [loading, setLoading] = useState(false)
  const [resume, setResume] = useState(null)
  const [savedToLibrary, setSavedToLibrary] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const photoRef = useRef(null)

  const jd = useMemo(() => analysisToJD(analysis), [analysis])

  // Preview identity: never show the sample candidate's name to a visitor —
  // use their account name once signed in, else a neutral placeholder. The
  // generated résumé carries the real name from their own material.
  const { user } = useAuth()
  const authName = user?.user_metadata?.full_name || user?.user_metadata?.name || null
  const previewName = isSample ? (authName || t('<Candidate Name>')) : (analysis.metadata?.candidateName || t('Your Name'))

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
        setUploadedText(prev => `${prev}\n\n--- ${f.name} ---\n${text}`.trim())
        setUploads(prev => [...prev, { name: f.name }])
        setError('')
      } catch {
        setError(t('Could not read {file}.', { file: f.name }))
      }
    }
    // Safari revokes File handles the moment the input's value is cleared —
    // reset only after every read has finished, never before.
    input.value = ''
  }

  function onPhoto(e) {
    const input = e.target
    const f = input.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => setPhoto(reader.result)
    reader.onloadend = () => { input.value = '' } // reset after the read (Safari)
    reader.readAsDataURL(f)
  }

  async function generate() {
    if (!canBuild) { onOpenSettings?.(); return }
    // The built-in sample can't be anyone's source material — without the
    // user's own résumé we'd generate the sample candidate's résumé for them.
    const ownMaterial = uploadedText.trim()
    if (isSample && !ownMaterial) {
      setError(t('Add your résumé first — upload a PDF or pick a saved one in the Starting Block. The sample job is just for browsing.'))
      return
    }
    setLoading(true); setError('')
    try {
      const resumeText = ownMaterial || analysisToResume(analysis)
      const links = linkedin.trim() ? [linkedin.trim()] : []
      // Only feed the target job when the candidate opted into "Tailor to this role".
      // When the user brought their own material, the model infers the name from
      // it — never stamp the analysis' candidate (for first-timers: the sample).
      const result = await buildResume({ resumeText, jd: tailor ? jd : null, length, tailor, candidateName: ownMaterial ? undefined : analysis.metadata?.candidateName, links })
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
          // Structured data + chosen layout/palette so the résumé can be re-rendered
          // and downloaded straight from the library (no photo — keeps storage light).
          data: result, layout, palette,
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

  const renderHtml = r => (layout === 'ats' ? renderAts(r) : renderDesigned(r, { palette, photo: displayPhoto }))
  const html = useMemo(() => (resume ? renderHtml(resume) : ''), [resume, layout, palette, displayPhoto])
  const sampleHtml = useMemo(() => sketchify(renderHtml(sampleResume(analysis, previewName, t)), t('sample · sketch')), [analysis, previewName, layout, palette, displayPhoto, t])

  function download() {
    if (!html) return
    const err = downloadResumeHtml(html, { length, layout })
    if (err === 'popup-blocked') setError(t('Allow pop-ups to download the PDF.'))
  }

  // Re-run the job match with the résumé we just tailored — updating THIS job's
  // existing analysis in place (never a new Job Picker entry). Closes the loop:
  // tailor → re-score → see the lift on the same card.
  const [rerunning, setRerunning] = useState(false)
  async function rerunAnalysis() {
    if (!resume || !onRerunAnalysis) return
    setRerunning(true); setError('')
    try {
      const resumeText = resumeToText(resume)
      const fresh = await analyze({ jd, resume: resumeText, candidateName: analysis.metadata?.candidateName })
      // Keep the SAME id + the original source JD so it replaces this job's card.
      const merged = {
        ...fresh,
        id: analysis.id,
        metadata: { ...fresh.metadata, ...analysis.metadata, ...fresh.metadata, candidateName: analysis.metadata?.candidateName || fresh.metadata?.candidateName },
        sourceJD: analysis.sourceJD || fresh.sourceJD,
        sourceResume: resumeText,
        // Stash the tailored résumé so the results page can offer its download.
        tailoredResume: { data: resume, layout, palette, date: Date.now() },
      }
      // Preserve the exact job identity fields from the original analysis.
      merged.metadata.jobTitle = analysis.metadata?.jobTitle || merged.metadata.jobTitle
      merged.metadata.company = analysis.metadata?.company || merged.metadata.company
      merged.metadata.jobNumber = analysis.metadata?.jobNumber || merged.metadata.jobNumber
      merged.metadata.jobUrl = analysis.metadata?.jobUrl || merged.metadata.jobUrl
      track('resume_rerun_analysis', {})
      onRerunAnalysis(merged)
    } catch (err) {
      setError(err instanceof QuotaError ? `${err.message} ${t('Add your own API key in Settings for unlimited.')}` : err.message)
      if (err instanceof QuotaError) onOpenSettings?.()
    } finally { setRerunning(false) }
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
        </div>
        {onClose && (
          <button onClick={onClose} aria-label={t('Close')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}>
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        {/* Controls */}
        <div className="overflow-y-auto p-5 space-y-4" style={{ borderRight: '1px solid var(--border-card)' }}>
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

          {/* Tailoring emphasis — General by default */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Tailoring')}</label>
            <div className="flex gap-1.5">
              <Opt active={!tailor} onClick={() => setTailor(false)}>{t('General')}</Opt>
              <Opt active={tailor} onClick={() => setTailor(true)}>{t('Tailor to this role')}</Opt>
            </div>
            <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
              {tailor ? (
                <>
                  {t('Tailored to')} <strong style={{ color: 'var(--text-secondary)' }}>{analysis.metadata?.jobTitle}</strong>
                  {analysis.metadata?.company ? <> {t('at')} <strong style={{ color: 'var(--text-secondary)' }}>{analysis.metadata.company}</strong></> : null}
                  {' — '}{t('mirrors the job’s keywords and leads with the most relevant experience.')}
                </>
              ) : t('A strong all-purpose résumé, not aimed at any one posting.')}
            </p>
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
                <div className="flex items-center gap-2 flex-wrap">
                  <Opt active={!photo} onClick={() => setPhoto(null)}>{t('No photo')}</Opt>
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
            </>
          )}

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
              <div className="flex items-center gap-2">
                {/* Close the loop: re-score THIS job with the résumé we just built,
                    updating the same card instead of spawning a new one. */}
                {onRerunAnalysis && !isSample && (
                  <button onClick={rerunAnalysis} disabled={rerunning} title={t('Re-score this job with your tailored résumé')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all disabled:opacity-50"
                    style={{ background: 'transparent', color: 'var(--accent)', border: '1px solid var(--accent)' }}>
                    {rerunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    {rerunning ? t('Re-scoring…') : t('Re-run analysis')}
                  </button>
                )}
                <button onClick={download} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold" style={{ background: '#15803d', color: '#fff' }}>
                  <Download className="w-3.5 h-3.5" /> {t('Download PDF')}
                </button>
              </div>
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
