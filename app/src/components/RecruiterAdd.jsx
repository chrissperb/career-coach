import { useState, useEffect } from 'react'
import { X, Briefcase, User, Check, Sparkles } from 'lucide-react'
import { Capture, RunningStory } from './NewAnalysisModal.jsx'
import { POOL, PIPELINE } from '../data/v3seed.js'
import { useLang } from '../i18n.jsx'

// Recruiter Add — the same capture experience as the candidate's "New analysis"
// modal (the shared Capture component: Upload PDF / From URL, rescue rail and
// paste fallback included). mode 'opening' captures a JD; mode 'candidate'
// captures a résumé. Optionally match against the counterpart right away —
// running it plays the shared storytelling loader, then delivers the recruiter
// to the Bullseye (not a candidate match board). The demo seed is static, so
// the run is a staged pass; real matching lands with per-firm data.

export default function RecruiterAdd({ mode, onClose, onDone }) {
  const { t } = useLang()
  const isOpening = mode === 'opening'
  const [view, setView] = useState('form') // form | running
  const [src, setSrc] = useState(null)      // captured JD or résumé
  const [matchIds, setMatchIds] = useState([])
  const [result, setResult] = useState(null)

  const counterpart = isOpening ? POOL : PIPELINE
  const cLabel = isOpening ? t('candidates from your pool') : t('openings in your pipeline')
  const title = isOpening ? t('New job opening') : t('New candidate')
  const srcLabel = isOpening ? t('Job description') : t('Résumé')

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && view === 'form') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, view])

  // The staged run: let the loader play its beats, then complete to Bullseye.
  useEffect(() => {
    if (view !== 'running') return
    const id = setTimeout(() => setResult({ ok: true }), 4800)
    return () => clearTimeout(id)
  }, [view])

  const toggle = id => setMatchIds(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])

  return (
    <div className="fixed inset-0 z-[74] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.8)', backdropFilter: 'blur(4px)', padding: 24 }}
      onClick={() => { if (view === 'form') onClose() }}>
      <div onClick={e => e.stopPropagation()} className="overflow-y-auto" style={{ width: 'min(600px, 100%)', maxHeight: '90vh', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        <div className="flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div className="flex items-center" style={{ gap: 9 }}>
            {isOpening ? <Briefcase style={{ width: 18, height: 18, color: 'var(--accent)' }} /> : <User style={{ width: 18, height: 18, color: 'var(--accent)' }} />}
            <h2 className="whitespace-nowrap" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{title}</h2>
          </div>
          <button onClick={onClose} aria-label={t('Close')} className="flex items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)' }}><X style={{ width: 17, height: 17 }} /></button>
        </div>

        {view === 'running' ? (
          <RunningStory result={result} error="" onComplete={() => onDone(matchIds.length > 0)} t={t} />
        ) : (
          <div style={{ padding: '22px 24px 26px' }}>
            {/* Capture — identical to the candidate flow (shared component). */}
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', margin: '0 0 10px' }}>{srcLabel}</p>
            <Capture kind={isOpening ? 'jd' : 'resume'} captured={src} onCapture={setSrc} onClear={() => setSrc(null)} t={t} />

            {/* Optional immediate match against the counterpart */}
            <div className="flex items-baseline justify-between" style={{ margin: '22px 0 10px' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{t('Match now against…')}</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text-muted)' }}>{t('optional')} · {cLabel}</span>
            </div>
            <div className="flex flex-col overflow-y-auto" style={{ gap: 8, maxHeight: 220 }}>
              {counterpart.map(item => {
                const on = matchIds.includes(item.id)
                const label = isOpening ? item.name : item.jobTitle
                const sub = isOpening ? item.title : item.client
                const logoBg = isOpening ? item.avatarBg : item.clientBg
                const glyph = isOpening ? item.name.split(' ').map(p => p[0]).join('') : item.clientLogo
                return (
                  <button key={item.id} onClick={() => toggle(item.id)} className="w-full flex items-center text-left" style={{ gap: 11, padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid ' + (on ? 'var(--accent)' : 'var(--border-card)'), background: on ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                    <span className="flex items-center justify-center shrink-0" style={{ width: 32, height: 32, borderRadius: isOpening ? '50%' : 8, background: logoBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700 }}>{glyph}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
                      <span className="block" style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{sub}</span>
                    </span>
                    <span className="flex items-center justify-center shrink-0" style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid ' + (on ? 'var(--accent)' : 'var(--border-input)'), background: on ? 'var(--accent)' : 'transparent' }}>{on && <Check style={{ width: 12, height: 12, color: 'var(--accent-contrast)' }} />}</span>
                  </button>
                )
              })}
            </div>

            <button onClick={() => setView('running')} disabled={!src}
              className="w-full inline-flex items-center justify-center gap-2 font-semibold transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ marginTop: 22, padding: '12px', borderRadius: 'var(--radius-lg)', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 15, border: 'none' }}>
              <Sparkles style={{ width: 16, height: 16 }} />
              {matchIds.length > 0 ? t('Add & match {n} → Bullseye', { n: matchIds.length }) : (isOpening ? t('Add opening') : t('Add candidate'))}
            </button>
            {!src && <p className="text-center" style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', margin: '10px 0 0' }}>{isOpening ? t('capture a job description to begin') : t('capture a résumé to begin')}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
