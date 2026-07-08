import { useState, useEffect } from 'react'
import { X, Sparkles } from 'lucide-react'
import { RunningStory } from './NewAnalysisModal.jsx'
import { analyze } from '../lib/api.js'
import { loadResumes } from '../lib/resumes.js'
import { CLASSIFIEDS } from '../data/v3seed.js'
import { useLang } from '../i18n.jsx'

// Classifieds / Classificados — the newspaper reborn as job discovery. Jobs
// matched to the candidate's résumé are laid out as newsprint ads; circle the
// ones you like with a red marker (like a physical paper), then run one or all
// through the REAL analysis pipeline — each circled ad becomes an analysis and
// you land on the Job Match board of the best one. The hidden per-listing
// `score` orders the run only; it is never shown on the ad.

const CL_PAPER = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.42 0 0 0 0 0.33 0 0 0 0 0.16 0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\"), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6'%3E%3Crect width='6' height='6' fill='none'/%3E%3Ccircle cx='1' cy='1' r='0.5' fill='%232a2113' opacity='0.05'/%3E%3C/svg%3E\")"

const SERIF = 'Georgia, "Times New Roman", serif'
const INK = '#2a2113', FADED = '#6b5c38', RULE = '#c9ba92'

// Hand-drawn red marker ellipse around a circled ad, drawn on with a "woosh".
function ClRedCircle() {
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="pointer-events-none" style={{ position: 'absolute', inset: -6, width: 'calc(100% + 12px)', height: 'calc(100% + 12px)' }} aria-hidden="true">
      <ellipse cx="100" cy="60" rx="93" ry="52" fill="none" stroke="#c0271d" strokeWidth="3" strokeLinecap="round" opacity="0.85" transform="rotate(-1.5 100 60)"
        strokeDasharray="470" strokeDashoffset="470" style={{ animation: 'cl-woosh 0.5s var(--ease-out) forwards' }} />
    </svg>
  )
}

// One listing → the JD text the analysis pipeline reads.
function listingToJD(job, skills) {
  return [
    `Job Title: ${job.title}`,
    `Company: ${job.company}`,
    `Location: ${job.location}`,
    `Salary: ${job.salary}`,
    `Focus areas: ${job.tags.join(', ')}`,
    '',
    job.blurb,
    '',
    `This role was matched to the candidate's skills: ${skills.join(', ')}.`,
  ].join('\n')
}

export default function Classifieds({ onClose, onAnalyzed, fallbackResume }) {
  const { t } = useLang()
  const C = CLASSIFIEDS
  const [circled, setCircled] = useState([])
  const [view, setView] = useState('paper') // paper | running
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  // The paper is matched to the candidate's résumé — newest saved first, else
  // the résumé already on the active analysis.
  const saved = loadResumes()
  const resumeText = saved[0]?.text || fallbackResume || ''
  const basedOn = saved[0]?.name || C.basedOn

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && view === 'paper') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, view])

  const toggle = id => setCircled(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id])
  const n = circled.length

  // Run the circled ads through the real pipeline, worst hidden score first so
  // the best lands last — the picker opens on the strongest match.
  async function run(ids) {
    const jobs = C.listings.filter(j => ids.includes(j.id)).sort((a, b) => a.score - b.score)
    if (!jobs.length || !resumeText) return
    setView('running'); setError(''); setResult(null)
    let landed = 0
    for (const job of jobs) {
      try {
        const parsed = await analyze({ jd: listingToJD(job, C.skills), resume: resumeText, candidateName: '' })
        parsed.sourceResume = resumeText
        parsed.sourceJD = listingToJD(job, C.skills)
        parsed.metadata = parsed.metadata || {}
        parsed.metadata.analysisDate = new Date().toISOString().slice(0, 10)
        parsed.metadata.jobTitle = parsed.metadata.jobTitle || job.title
        parsed.metadata.companyName = parsed.metadata.companyName || job.company
        onAnalyzed(parsed)
        landed++
      } catch (err) {
        if (!landed && job === jobs[jobs.length - 1]) {
          setError(err.message || t('Something went wrong — please try again.'))
          setView('paper')
          return
        }
      }
    }
    if (landed) setResult({ landed })
    else { setError(t('Something went wrong — please try again.')); setView('paper') }
  }

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center" style={{ background: 'rgba(10,7,4,0.9)', backdropFilter: 'blur(3px)', padding: '22px 18px 0' }} onClick={() => { if (view === 'paper') onClose() }}>
      <div onClick={e => e.stopPropagation()} className="relative flex flex-col overflow-hidden" style={{ width: 'min(940px, 100%)', flex: 1, minHeight: 0, background: '#f5efdd', backgroundImage: CL_PAPER, boxShadow: '0 24px 60px rgba(0,0,0,0.55)', borderRadius: '3px 3px 0 0' }}>
        {view === 'running' ? (
          <RunningStory result={result} error={error} onComplete={() => onClose()} t={t} />
        ) : (
          <>
            <button onClick={onClose} aria-label={t('Close')} className="absolute z-[5] flex items-center justify-center hover:opacity-80" style={{ top: 12, right: 12, width: 34, height: 34, borderRadius: '50%', border: '1px solid ' + RULE, background: '#efe6cc', color: FADED }}><X style={{ width: 17, height: 17 }} /></button>

            {/* Masthead */}
            <div className="text-center shrink-0" style={{ padding: '20px 34px 0' }}>
              <div style={{ fontFamily: SERIF, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.22em', color: FADED, borderBottom: '1px solid ' + RULE, paddingBottom: 6 }}>{t('matched to your résumé · circle what fits')}</div>
              <h1 style={{ margin: '10px 0 8px', fontFamily: '"UnifrakturMaguntia", ' + SERIF, fontSize: 'clamp(34px, 7vw, 52px)', fontWeight: 400, color: INK, lineHeight: 1 }}>{t('The Classifieds')}</h1>
              <div className="flex justify-between items-center" style={{ borderTop: '2px solid ' + INK, borderBottom: '1px solid ' + INK, padding: '5px 2px', fontFamily: SERIF, fontSize: 11.5, color: INK }}>
                <span>{C.edition}</span>
                <span style={{ fontWeight: 700 }}>{t('SITUATIONS MATCHING YOUR SKILLS')}</span>
                <span>{t('{n} listings', { n: C.listings.length })}</span>
              </div>
              <p style={{ margin: '8px 0 2px', fontFamily: SERIF, fontSize: 12.5, fontStyle: 'italic', color: FADED }}>
                {t('Based on')} {basedOn} — {C.skills.join(' · ')}
              </p>
            </div>

            {/* Ads — newspaper columns */}
            <div className="flex-1 overflow-y-auto" style={{ padding: '14px 34px 24px' }}>
              <p className="text-center" style={{ margin: '0 0 12px', fontFamily: SERIF, fontSize: 12, color: FADED }}>{t('Tap a listing to circle it in red, like you would on the morning paper.')}</p>
              <div style={{ columnWidth: 260, columnGap: 28, columnRule: '1px solid ' + RULE }}>
                {C.listings.map(job => {
                  const on = circled.includes(job.id)
                  return (
                    <div key={job.id} onClick={() => toggle(job.id)} role="button" tabIndex={0}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(job.id) } }}
                      className="relative cursor-pointer" style={{ breakInside: 'avoid', marginBottom: 18, padding: '12px 8px 14px', borderBottom: '1px solid ' + RULE }}>
                      {on && <ClRedCircle />}
                      <h3 style={{ margin: 0, fontFamily: SERIF, fontSize: 17, fontWeight: 700, color: INK, lineHeight: 1.15 }}>{job.title}</h3>
                      <div style={{ fontFamily: SERIF, fontSize: 12.5, fontStyle: 'italic', color: FADED, margin: '2px 0 6px' }}>{job.company} — {job.location}</div>
                      <p style={{ margin: '0 0 7px', fontFamily: SERIF, fontSize: 12.5, lineHeight: 1.5, color: '#3d3320' }}>{job.blurb}</p>
                      <div className="flex items-center justify-between" style={{ gap: 6 }}>
                        <span style={{ fontFamily: SERIF, fontSize: 11.5, fontWeight: 700, color: INK }}>{job.salary}</span>
                        <span style={{ fontFamily: SERIF, fontSize: 10.5, color: FADED }}>{job.tags.join(' · ')}</span>
                      </div>
                      {on && <span className="absolute" style={{ top: 6, left: 2, fontFamily: 'var(--font-display)', fontSize: 15, color: '#c0271d', transform: 'rotate(-8deg)' }}>{t('✓ circled')}</span>}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Action tray */}
            <div className="shrink-0 flex items-center flex-wrap" style={{ borderTop: '2px solid ' + INK, background: '#efe6cc', padding: '14px 24px', gap: 14 }}>
              <div className="flex-1" style={{ minWidth: 160 }}>
                <div style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 700, color: INK }}>{n === 0 ? t('Nothing circled yet') : n === 1 ? t('1 listing circled') : t('{n} listings circled', { n })}</div>
                <div style={{ fontFamily: SERIF, fontSize: 11.5, fontStyle: 'italic', color: FADED }}>
                  {!resumeText ? t('Add a résumé in New analysis first — the paper matches against it.')
                    : n === 0 ? t('Circle the ones worth a shot.') : t('Run them through analysis to see your true match.')}
                </div>
                {error && <div style={{ fontFamily: SERIF, fontSize: 11.5, color: '#c0271d', marginTop: 3 }}>{error}</div>}
              </div>
              <button onClick={() => resumeText && run(C.listings.map(j => j.id))} disabled={!resumeText}
                className="whitespace-nowrap transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid ' + RULE, background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: INK }}>{t('Run all {n}', { n: C.listings.length })}</button>
              <button onClick={() => n > 0 && resumeText && run(circled)} disabled={n === 0 || !resumeText}
                className="inline-flex items-center whitespace-nowrap transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ gap: 7, padding: '10px 18px', borderRadius: 'var(--radius-md)', border: 'none', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700 }}>
                <Sparkles style={{ width: 15, height: 15 }} /> {n > 0 ? t('Analyze {n} circled', { n }) : t('Analyze circled')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
