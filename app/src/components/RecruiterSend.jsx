import { useState, useEffect } from 'react'
import { X, Send, Check, FileText, Users, Briefcase, Compass } from 'lucide-react'
import { ScorePill, CandAvatar } from './RecruiterApp.jsx'
import { useLang } from '../i18n.jsx'

// Send prep — the recruiter delivers a Career Coach prep package to their
// candidate AND grants platform access, co-branded "powered by {firm}". Two
// steps: compose (what's included, from the Dossier) → sent confirmation.

export default function RecruiterSend({ firm, candidate, role, onClose }) {
  const { t } = useLang()
  const F = firm
  const [step, setStep] = useState('compose') // compose | sent
  const [grantAccess, setGrantAccess] = useState(true)
  const [note, setNote] = useState('')
  const score = candidate && role ? candidate.matches[role.id] : null
  const first = candidate ? candidate.name.split(' ')[0] : t('candidate')

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const d = role ? role.dossier : {}
  const includes = role ? [
    { Icon: FileText, label: t('Fit & gap analysis'), on: score != null, detail: score != null ? t('{score}% match on file', { score }) : t('run one first') },
    { Icon: Users, label: t('Interview panel'), on: d.panel && d.panel.length > 0, detail: d.panel && d.panel.length ? t('{n} people', { n: d.panel.length }) : t('none in dossier') },
    { Icon: Briefcase, label: t('End client'), on: !!d.endClient, detail: d.endClient || t('not set') },
    { Icon: Compass, label: t('Role Model'), on: !!(d.roleModelUrl || d.roleModelNote), detail: (d.roleModelUrl || d.roleModelNote) ? t('who to study') : t('not set') },
  ] : []

  return (
    <div className="fixed inset-0 z-[72] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.8)', backdropFilter: 'blur(4px)', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(560px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Co-brand header: {firm} × CC */}
        <div className="flex items-center justify-between" style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-card)' }}>
          <div className="flex items-center" style={{ gap: 8 }}>
            <span className="flex items-center justify-center" style={{ width: 26, height: 26, borderRadius: 6, background: F.logoBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700 }}>{F.logo}</span>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{F.name}</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)' }}>×</span>
            <span className="flex items-center justify-center" style={{ width: 24, height: 24, borderRadius: 5, background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12 }}>CC</span>
          </div>
          <button onClick={onClose} aria-label={t('Close')} className="flex items-center justify-center hover:opacity-80" style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)' }}><X style={{ width: 16, height: 16 }} /></button>
        </div>

        {step === 'compose' ? (
          <div style={{ padding: '20px 22px 24px' }}>
            <h2 style={{ margin: '0 0 4px', fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{t('Send prep package')}</h2>
            <p style={{ margin: '0 0 18px', fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-secondary)' }}>{t('Deliver a tailored Career Coach prep package to your candidate.')}</p>

            {/* Recipient */}
            <div className="flex items-center" style={{ gap: 12, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', marginBottom: 16 }}>
              {candidate && <CandAvatar c={candidate} size={40} />}
              <div className="flex-1 min-w-0">
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{candidate ? candidate.name : t('Select a candidate')}</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-secondary)' }}>{t('for')} {role ? role.jobTitle + ' · ' + role.client : '—'}</div>
              </div>
              {score != null && <ScorePill s={score} />}
            </div>

            {/* What's included (from the Dossier) */}
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 8px' }}>{t('In the package · from your dossier')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: 8, marginBottom: 16 }}>
              {includes.map(it => (
                <div key={it.label} className="flex items-center" style={{ gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', opacity: it.on ? 1 : 0.55 }}>
                  <span className="flex items-center justify-center shrink-0" style={{ width: 26, height: 26, borderRadius: 6, background: it.on ? 'color-mix(in srgb, #16a34a 15%, transparent)' : 'var(--track)', color: it.on ? '#16a34a' : 'var(--text-muted)' }}>
                    {it.on ? <Check style={{ width: 14, height: 14 }} /> : <it.Icon style={{ width: 14, height: 14 }} />}
                  </span>
                  <div className="min-w-0">
                    <div className="whitespace-nowrap" style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>{it.label}</div>
                    <div className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>{it.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Grant platform access */}
            <button onClick={() => setGrantAccess(g => !g)} className="w-full flex items-center text-left" style={{ gap: 11, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: grantAccess ? 'var(--surface-tint)' : 'var(--surface-input)', border: '1px solid ' + (grantAccess ? 'var(--border-tint)' : 'var(--border-input)'), marginBottom: 14 }}>
              <span className="relative shrink-0" style={{ width: 34, height: 20, borderRadius: 99, background: grantAccess ? 'var(--accent)' : 'var(--track)', transition: 'background var(--dur-base) ease' }}>
                <span className="absolute" style={{ top: 2, left: grantAccess ? 16 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left var(--dur-base) var(--ease-out)' }} />
              </span>
              <span className="flex-1">
                <span className="block" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{t('Grant full platform access')}</span>
                <span className="block" style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)' }}>{t('{name} can run mock interviews, cue cards & builders — powered by {firm}.', { name: first, firm: F.name })}</span>
              </span>
            </button>

            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t('A note from your recruiter at {firm}…', { firm: F.name })} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '10px 12px', fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.5, color: 'var(--text-primary)', outline: 'none', resize: 'vertical', marginBottom: 18 }} />

            <button onClick={() => setStep('sent')} disabled={!candidate || !role}
              className="w-full inline-flex items-center justify-center gap-2 font-semibold transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ padding: '12px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 15 }}>
              <Send style={{ width: 15, height: 15 }} /> {t('Send to {name}', { name: first })}
            </button>
          </div>
        ) : (
          <div className="text-center" style={{ padding: '34px 30px 30px' }}>
            <div className="flex items-center justify-center mx-auto" style={{ width: 68, height: 68, borderRadius: '50%', marginBottom: 16, background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', color: '#16a34a', boxShadow: 'var(--shadow-raised)' }}><Check style={{ width: 32, height: 32 }} /></div>
            <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>{t('Package on its way to {name}', { name: first })}</h2>
            <p className="mx-auto" style={{ margin: '0 auto 22px', maxWidth: 400, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {grantAccess
                ? t('{name} gets an email from {firm} with their prep package and a link to their own Career Coach workspace. Everything is co-branded to your firm.', { name: candidate.name, firm: F.name })
                : t('{name} gets an email from {firm} with their prep package. Everything is co-branded to your firm.', { name: candidate.name, firm: F.name })}
            </p>
            <button onClick={onClose} className="font-semibold transition-all hover:opacity-90" style={{ padding: '10px 22px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 14 }}>{t('Done')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
