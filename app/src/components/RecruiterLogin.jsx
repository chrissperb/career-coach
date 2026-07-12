import { useState, useEffect } from 'react'
import { X, Briefcase } from 'lucide-react'
import { FIRMS } from '../data/v3seed.js'
import { useLang } from '../i18n.jsx'
import fleetForceLogo from '../assets/fleetforce-logo.png'

// Enterprise login — shown when someone opens Recruiter Mode. Same look & feel
// as the candidate "sync across devices" card, but firm-first: pick your company
// (branded cards), then enter the firm password. Once upon ♻️ is invite-only via
// an access code. On success → the firm's workspace.
// Passwords are demo placeholders; production wires real per-firm auth + seats.

// Firm brandmarks — wordmark-style lockups (approximations; swap for real SVGs).
function BrandMark({ id, size = 52 }) {
  if (id === 'applyi') return (
    <span className="inline-flex items-center" style={{ height: size, padding: '0 14px', borderRadius: 12, background: '#4f46e5', color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.42, fontWeight: 800, letterSpacing: '-0.02em' }}>
      applyi<span style={{ color: '#c7d2fe' }}>.</span>
    </span>
  )
  if (id === 'steps') return (
    <span className="inline-flex items-center" style={{ gap: 7, height: size, padding: '0 16px', borderRadius: 12, background: '#0b1220', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 800, letterSpacing: '0.14em' }}>
      <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20 L10 20 L10 14 L15 14 L15 8 L20 8 L20 4" stroke="#0ea5e9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span style={{ color: '#fff' }}>STEPS</span>
    </span>
  )
  if (id === 'fleetforce') return (
    <span className="inline-flex items-center justify-center" style={{ height: size, maxWidth: '100%', padding: '0 10px', borderRadius: 12, background: '#fff' }}>
      <img src={fleetForceLogo} alt="Fleet Force Solutions" style={{ maxHeight: size * 0.74, maxWidth: '100%', width: 'auto', height: 'auto', objectFit: 'contain' }} />
    </span>
  )
  return (
    <span className="inline-flex items-center" style={{ gap: 7, height: size, padding: '0 14px', borderRadius: 12, background: '#16a34a', color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.3, fontWeight: 700 }}>
      <span style={{ fontSize: size * 0.42 }}>♻️</span> Once upon
    </span>
  )
}

const FIELD = { width: '100%', boxSizing: 'border-box', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '12px 13px', fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--text-primary)', outline: 'none' }

export default function RecruiterLogin({ onAuthed, onClose }) {
  const { t } = useLang()
  const cards = FIRMS.filter(f => !f.generic)
  const [picked, setPicked] = useState(null) // firm id
  const [code, setCode] = useState('')       // access-code path (Once upon ♻️)
  const [pass, setPass] = useState('')
  const [err, setErr] = useState(false)

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const firm = FIRMS.find(f => f.id === picked)
  function submitPass() {
    if (firm && pass === firm.password) onAuthed(firm)
    else setErr(true)
  }
  function submitCode() {
    const match = FIRMS.find(f => f.password === code.trim())
    if (match) onAuthed(match)
    else setErr(true)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.82)', backdropFilter: 'blur(4px)', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="relative" style={{ width: 'min(480px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)', padding: '34px 30px' }}>
        <button onClick={onClose} aria-label={t('Close')} className="absolute flex items-center justify-center hover:opacity-80" style={{ top: 16, right: 16, width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}><X style={{ width: 17, height: 17 }} /></button>

        {/* Co-brand mark */}
        <div className="flex items-center justify-center" style={{ gap: 9, marginBottom: 16 }}>
          <div className="cc-believe flex items-center justify-center" style={{ width: 46, height: 46, borderRadius: 'var(--radius-md)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text-muted)' }}>×</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-secondary)' }}>{t('your firm')}</span>
        </div>

        {!picked ? (
          <>
            <h2 className="text-center" style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.05 }}>{t('Recruiter sign in')}</h2>
            <p className="text-center" style={{ margin: '0 0 22px', fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)' }}>{t('Choose your firm to enter your Enterprise workspace.')}</p>

            <div className="grid grid-cols-3" style={{ gap: 10, marginBottom: 14 }}>
              {cards.map(f => (
                <button key={f.id} onClick={() => { setPicked(f.id); setErr(false); setPass('') }}
                  className="flex flex-col items-center"
                  style={{ gap: 10, padding: '20px 8px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', transition: 'border-color var(--dur-base) ease, transform var(--dur-fast) ease' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = f.accent; e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-card)'; e.currentTarget.style.transform = 'none' }}>
                  <BrandMark id={f.id} size={46} />
                  <span className="text-center" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{f.name}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>{t(f.region)}</span>
                </button>
              ))}
            </div>

            {/* Invite-only access code (Once upon ♻️) */}
            <div style={{ borderTop: '1px dashed var(--border-card)', paddingTop: 14 }}>
              <p className="text-center" style={{ margin: '0 0 8px', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{t('Invited by access code?')}</p>
              <div className="flex" style={{ gap: 8 }}>
                <input value={code} onChange={e => { setCode(e.target.value); setErr(false) }} onKeyDown={e => e.key === 'Enter' && submitCode()} placeholder={t('Enter access code')} style={FIELD} />
                <button onClick={submitCode} disabled={!code.trim()}
                  className="font-semibold transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ padding: '0 18px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 14 }}>{t('Enter')}</button>
              </div>
              {err && !picked && <p className="text-center" style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--data-red)' }}>{t('That code didn’t match — check with your admin.')}</p>}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center" style={{ gap: 10, marginBottom: 18 }}>
              <BrandMark id={firm.id} size={60} />
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{firm.name}</h2>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{t('Enter your firm password to continue.')}</p>
            </div>
            <input autoFocus type="password" value={pass} onChange={e => { setPass(e.target.value); setErr(false) }} onKeyDown={e => e.key === 'Enter' && submitPass()} placeholder={t('Firm password')} style={{ ...FIELD, borderColor: err ? 'var(--data-red)' : 'var(--border-input)', marginBottom: err ? 8 : 14 }} />
            {err && <p style={{ margin: '0 0 14px', fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--data-red)' }}>{t('Wrong password — try again.')}</p>}
            <button onClick={submitPass} disabled={!pass}
              className="w-full inline-flex items-center justify-center gap-2 font-semibold transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ padding: '12px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 15 }}>
              <Briefcase style={{ width: 16, height: 16 }} /> {t('Enter workspace')}
            </button>
            <button onClick={() => { setPicked(null); setErr(false) }} className="block mx-auto hover:opacity-80" style={{ marginTop: 12, border: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-muted)' }}>{t('← choose a different firm')}</button>
          </>
        )}

        <p className="text-center" style={{ margin: '20px 0 0', fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('Enterprise access is provisioned per firm. Candidates don’t need this — they sign in from their own workspace.')}</p>
      </div>
    </div>
  )
}
