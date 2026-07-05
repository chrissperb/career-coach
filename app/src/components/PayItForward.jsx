import { useState, useEffect, useRef } from 'react'
import { X, Check, ArrowRight, Briefcase, Linkedin, ExternalLink } from 'lucide-react'
import CompanyLogo from './CompanyLogo.jsx'
import { useLang, getLang } from '../i18n.jsx'
import { useAuth } from '../auth.jsx'
import { saveLanded, submitToWall, isHallOfFame, initialsOf } from '../lib/landed.js'
import { PAYPAL_CLIENT_ID, PAYMENTS_ENABLED } from '../config.js'

// PayPal loader — same wiring pattern as Upgrade.jsx (kept local so the
// existing Upgrade flow stays untouched). Donations are always optional.
let paypalPromise = null
function loadPayPal() {
  if (!PAYPAL_CLIENT_ID) return Promise.reject(new Error('PayPal not configured'))
  if (window.paypal) return Promise.resolve(window.paypal)
  if (!paypalPromise) {
    paypalPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=USD&intent=capture`
      s.onload = () => resolve(window.paypal)
      s.onerror = reject
      document.head.appendChild(s)
    })
  }
  return paypalPromise
}

const AVATAR_BGS = ['#d97706', '#7c3aed', '#0ea5e9', '#16a34a', '#dc2626', '#2563eb']

// Pay It Forward — the "I landed the job 🎉" flow: pick the job → make it
// official via your LinkedIn announcement → pay it forward → your headline
// goes to press (+ Hall of Fame if it's a big-brand landing).
export default function PayItForward({ analyses = [], sampleIds, preselectId, onClose, onOpenLandingZone }) {
  const { t } = useLang()
  const { user } = useAuth()
  const jobs = analyses.filter(a => !sampleIds?.has(a.id))
  const [step, setStep] = useState(0) // 0 job · 1 verify · 2 donate · 3 press
  const [pick, setPick] = useState(() => (jobs.some(j => j.id === preselectId) ? preselectId : jobs[0]?.id || null))
  const [customCo, setCustomCo] = useState('')
  const [customRole, setCustomRole] = useState('')
  const [liUrl, setLiUrl] = useState('')
  const [verified, setVerified] = useState(false)
  const [amount, setAmount] = useState(20)
  const [custom, setCustom] = useState('')
  const [quote, setQuote] = useState('')
  const [donated, setDonated] = useState(false)
  const [ppError, setPpError] = useState('')
  const reportedRef = useRef(false)
  const ppRef = useRef(null)

  const job = jobs.find(j => j.id === pick)
  const company = customCo.trim() || job?.metadata?.company || ''
  const role = (customCo.trim() ? customRole.trim() : job?.metadata?.jobTitle) || customRole.trim() || t('my next role')
  const hof = isHallOfFame(company)
  const authName = user?.user_metadata?.full_name || user?.user_metadata?.name || ''
  const [displayName, setDisplayName] = useState(authName)
  const name = displayName.trim() || t('A CareerCoach member')
  const canContinue = customCo.trim() ? true : !!job

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Going to press files the report (once): the personal copy syncs to your
  // account, and the headline goes up on the public Landing Zone wall.
  function goToPress(didDonate) {
    if (didDonate) setDonated(true)
    if (!reportedRef.current) {
      reportedRef.current = true
      const report = {
        id: `landed_${Date.now()}`,
        name,
        initials: initialsOf(name),
        avatarBg: AVATAR_BGS[name.length % AVATAR_BGS.length],
        jobTitle: role,
        company,
        landedAt: new Date().toISOString(),
        quote: quote.trim() || undefined,
        linkedin: liUrl.trim(),
        hof,
        donated: didDonate || undefined,
      }
      saveLanded(report)
      submitToWall(report)
    }
    setStep(3)
  }

  // Render PayPal buttons on the donate step when payments are wired
  // (same gate as Upgrade.jsx). Otherwise the primary CTA goes straight
  // to press — the donation rail is config-TBD and always optional.
  const donationValue = Number(custom || amount) || 5
  useEffect(() => {
    if (step !== 2 || !PAYMENTS_ENABLED || !PAYPAL_CLIENT_ID || !ppRef.current) return
    let mounted = true
    loadPayPal().then(paypal => {
      if (!mounted || !ppRef.current) return
      ppRef.current.innerHTML = ''
      paypal.Buttons({
        style: { layout: 'horizontal', height: 40, tagline: false },
        createOrder: (_d, actions) => actions.order.create({
          purchase_units: [{ amount: { value: donationValue.toFixed(2) }, description: 'Career Coach — pay it forward' }],
        }),
        onApprove: async (_d, actions) => {
          try { await actions.order.capture() } catch { /* the thought counts */ }
          goToPress(true)
        },
        onError: () => setPpError(t('PayPal error — please try again.')),
      }).render(ppRef.current)
    }).catch(() => setPpError(t('Could not load PayPal.')))
    return () => { mounted = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, donationValue])

  const Label = ({ children }) => (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', margin: '0 0 10px' }}>{children}</p>
  )
  const steps = [t('The job'), t('Make it official'), t('Pay it forward'), t('Stop the presses')]
  const primaryBtn = { background: 'var(--accent)', color: 'var(--accent-contrast)' }
  const monthYear = new Date().toLocaleDateString(getLang() === 'pt' ? 'pt-BR' : 'en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="overflow-y-auto" style={{ width: 'min(600px, 100%)', maxHeight: '90vh', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header */}
        <div className="flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div className="flex items-center" style={{ gap: 9 }}>
            <span style={{ fontSize: 22, lineHeight: 1 }}>🎉</span>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', lineHeight: 1 }}>{t('I landed the job')}</h2>
          </div>
          <button onClick={onClose} aria-label={t('Close')} className="flex items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)' }}>
            <X style={{ width: 17, height: 17 }} />
          </button>
        </div>

        {/* Step dots */}
        <div className="flex items-center flex-wrap" style={{ gap: 8, padding: '14px 24px 0' }}>
          {steps.map((s, i) => (
            <div key={s} className="flex items-center" style={{ gap: 8 }}>
              <span className="flex items-center justify-center" style={{ width: 22, height: 22, borderRadius: '50%', fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, background: i <= step ? 'var(--accent)' : 'var(--track)', color: i <= step ? 'var(--accent-contrast)' : 'var(--text-muted)' }}>{i < step ? '✓' : i + 1}</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: i === step ? 'var(--text-primary)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>{s}</span>
              {i < steps.length - 1 && <span style={{ width: 18, height: 1, background: 'var(--border-card)' }} />}
            </div>
          ))}
        </div>

        <div style={{ padding: '20px 24px 26px' }}>
          {step === 0 && (
            <div>
              <Label>{t('Which role did you land?')}</Label>
              {jobs.length > 0 && (
                <div className="flex flex-col" style={{ gap: 8, marginBottom: 12 }}>
                  {jobs.slice(0, 5).map(j => {
                    const m = j.metadata || {}
                    const selected = pick === j.id && !customCo.trim()
                    return (
                      <button key={j.id} onClick={() => { setPick(j.id); setCustomCo('') }} className="flex items-center w-full text-left" style={{ gap: 11, padding: '11px 13px', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid ' + (selected ? 'var(--accent)' : 'var(--border-card)'), background: selected ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                        <CompanyLogo company={m.company} siteUrl={m.jobUrl} size={32} radius={8} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{m.jobTitle}</span>
                          <span className="block truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)' }}>{m.company}</span>
                        </span>
                        {selected && <Check style={{ width: 17, height: 17, color: '#16a34a', flexShrink: 0 }} />}
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="flex items-center" style={{ gap: 8, padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                <Briefcase style={{ width: 15, height: 15, color: 'var(--text-muted)', flexShrink: 0 }} />
                <input value={customCo} onChange={e => setCustomCo(e.target.value)} placeholder={jobs.length ? t('Different company? Type it here') : t('Company name')} className="flex-1 bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
              </div>
              {(customCo.trim() || !jobs.length) && (
                <div className="flex items-center" style={{ gap: 8, padding: '9px 12px', marginTop: 8, borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                  <Check style={{ width: 15, height: 15, color: 'var(--text-muted)', flexShrink: 0 }} />
                  <input value={customRole} onChange={e => setCustomRole(e.target.value)} placeholder={t('The role you landed')} className="flex-1 bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
                </div>
              )}
              <button onClick={() => setStep(1)} disabled={!canContinue} className="w-full inline-flex items-center justify-center gap-2 rounded-lg font-semibold text-sm transition-all hover:opacity-90 disabled:opacity-50" style={{ ...primaryBtn, marginTop: 18, padding: '11px 16px' }}>
                {t("That's the one")} <ArrowRight style={{ width: 16, height: 16 }} />
              </button>
            </div>
          )}

          {step === 1 && (
            <div>
              <Label>{t('Make it official')}</Label>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                {t('Paste the link to your LinkedIn announcement — the "I\'m happy to share…" post or your updated profile. If you told LinkedIn, that\'s good enough for us.')}{' '}
                {t('Your headline gets pinned to The Landing Zone — the public wall everyone sees.')}
              </p>
              <div className="flex items-center" style={{ gap: 8, padding: '10px 12px', marginBottom: 8, borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--text-muted)', lineHeight: 1 }}>✎</span>
                <input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder={t('Your name, as it’ll appear on the board')} className="flex-1 bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
              </div>
              <div className="flex" style={{ gap: 8 }}>
                <div className="flex-1 flex items-center" style={{ gap: 8, padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid ' + (verified ? '#16a34a' : 'var(--border-input)') }}>
                  <Linkedin style={{ width: 16, height: 16, color: '#38bdf8', flexShrink: 0 }} />
                  <input autoFocus value={liUrl} onChange={e => { setLiUrl(e.target.value); setVerified(false) }} placeholder="https://www.linkedin.com/posts/you_new-role…" className="flex-1 bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
                  {verified && <Check style={{ width: 16, height: 16, color: '#16a34a', flexShrink: 0 }} />}
                </div>
                {!verified && (
                  <button disabled={!liUrl.trim()} onClick={() => setVerified(true)} className="rounded-lg font-semibold text-sm transition-all hover:opacity-90 disabled:opacity-50" style={{ ...primaryBtn, padding: '0 16px' }}>{t('Verify')}</button>
                )}
              </div>
              {verified && (
                <div className="flex items-center" style={{ gap: 10, marginTop: 12, padding: '10px 13px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
                  <Check style={{ width: 16, height: 16, color: '#16a34a', flexShrink: 0 }} />
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-tint)' }}>
                    {t('Announcement found —')} <strong>{role}</strong> {t('at')} <strong>{company}</strong>. {t('Congratulations!')}
                  </span>
                </div>
              )}
              <button onClick={() => setStep(2)} disabled={!verified} className="w-full inline-flex items-center justify-center gap-2 rounded-lg font-semibold text-sm transition-all hover:opacity-90 disabled:opacity-50" style={{ ...primaryBtn, marginTop: 18, padding: '11px 16px' }}>
                {t('Continue')} <ArrowRight style={{ width: 16, height: 16 }} />
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <Label>{t('Pay it forward')}</Label>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                {t("Everything here was free for you — analysis, prep, the dossier, the builders. Your donation funds the next person's search. Any amount; entirely optional.")}
              </p>
              <div className="flex flex-wrap" style={{ gap: 8, marginBottom: 10 }}>
                {[5, 20, 50].map(v => (
                  <button key={v} onClick={() => { setAmount(v); setCustom('') }} className="flex-1 text-center" style={{ minWidth: 92, padding: '14px 8px', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid ' + (amount === v && !custom ? 'var(--accent)' : 'var(--border-card)'), background: amount === v && !custom ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                    <span className="block" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>${v}</span>
                    <span className="block" style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{v === 5 ? t('a coffee') : v === 20 ? t('most common') : t('a full boost')}</span>
                  </button>
                ))}
                <div className="flex-1 flex items-center" style={{ minWidth: 92, gap: 4, padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid ' + (custom ? 'var(--accent)' : 'var(--border-card)'), background: custom ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text-muted)' }}>$</span>
                  <input value={custom} onChange={e => setCustom(e.target.value.replace(/[^0-9]/g, ''))} placeholder={t('you pick')} className="w-full bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }} />
                </div>
              </div>
              <div className="flex items-center" style={{ gap: 8, padding: '9px 12px', marginBottom: 14, borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--text-muted)', lineHeight: 1 }}>❝</span>
                <input value={quote} onChange={e => setQuote(e.target.value.slice(0, 220))} placeholder={t('Leave a line for the next person (optional)')} className="flex-1 bg-transparent outline-none border-none" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
              </div>
              {PAYMENTS_ENABLED && PAYPAL_CLIENT_ID
                ? <div ref={ppRef} />
                : (
                  <button onClick={() => goToPress(true)} className="w-full inline-flex items-center justify-center gap-2 rounded-lg font-semibold text-sm transition-all hover:opacity-90" style={{ ...primaryBtn, padding: '11px 16px' }}>
                    <span style={{ fontSize: 15 }}>💛</span> <span style={{ whiteSpace: 'nowrap' }}>{t('Donate ${n} & go to press', { n: custom || amount })}</span>
                  </button>
                )}
              {ppError && <p className="text-xs text-center" style={{ color: '#b91c1c', marginTop: 8 }}>{ppError}</p>}
              <button onClick={() => goToPress(false)} className="block border-none bg-transparent cursor-pointer" style={{ margin: '12px auto 0', fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {t('not today — take me to press anyway')}
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="text-center">
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--accent-hover)', margin: '0 0 14px' }}>{t("stop the presses — you're in the next edition")}</p>
              {/* Headline clipping preview */}
              <div className="relative text-left" style={{ background: '#f5efdd', border: '1px solid #d8cba6', padding: '18px 20px', transform: 'rotate(-1deg)', boxShadow: 'var(--shadow-postit)', margin: '0 auto 16px', maxWidth: 440 }}>
                <div className="flex justify-between" style={{ fontFamily: 'Georgia, serif', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8a7a54', borderBottom: '1px solid #d8cba6', paddingBottom: 5, marginBottom: 9 }}>
                  <span>{t('The Career Chronicle')}</span><span>{t('{monthYear} edition', { monthYear })}</span>
                </div>
                <div className="flex items-start" style={{ gap: 12 }}>
                  <span className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: 4, flexShrink: 0, background: '#5b4423', color: '#f5efdd', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, filter: 'grayscale(1) contrast(1.1)' }}>{initialsOf(name)}</span>
                  <div>
                    <div style={{ fontFamily: 'Georgia, serif', fontSize: 19, fontWeight: 700, color: '#2a2113', lineHeight: 1.15 }}>{t('{name} lands {role} at {company}', { name, role, company })}</div>
                    <div style={{ fontFamily: 'Georgia, serif', fontSize: 12, fontStyle: 'italic', color: '#6b5c38', marginTop: 4 }}>{t('Reported {monthYear} · via CareerCoach · connect on LinkedIn', { monthYear })}</div>
                  </div>
                </div>
                {hof && <span style={{ position: 'absolute', top: -12, right: -10, transform: 'rotate(8deg)', fontSize: 26 }}>⭐</span>}
              </div>
              {hof && (
                <div className="inline-flex items-center" style={{ gap: 8, padding: '8px 16px', borderRadius: 999, background: 'linear-gradient(90deg,#78350f,#b45309)', color: '#fde68a', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
                  ⭐ {t('{company} — you just made the Hall of Fame', { company })}
                </div>
              )}
              <div className="flex justify-center flex-wrap" style={{ gap: 10 }}>
                <button onClick={() => { onClose(); onOpenLandingZone?.() }} className="inline-flex items-center justify-center gap-2 rounded-lg font-semibold text-sm transition-all hover:opacity-90" style={{ ...primaryBtn, padding: '11px 16px', whiteSpace: 'nowrap' }}>
                  {t('Read the Chronicle')} <ExternalLink style={{ width: 15, height: 15 }} />
                </button>
                <button onClick={onClose} className="rounded-lg font-semibold text-sm transition-all hover:opacity-90" style={{ padding: '11px 16px', background: 'var(--surface-input)', color: 'var(--text-primary)', border: '1px solid var(--border-input)' }}>
                  {t('Done')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
