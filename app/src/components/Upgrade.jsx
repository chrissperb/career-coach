import { useEffect, useRef, useState } from 'react'
import { X, Loader2, Check, CreditCard, Sparkles } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { usePro } from '../pro.jsx'
import { useLang } from '../i18n.jsx'
import { FN_URL, PAYPAL_CLIENT_ID, PRO_PRICE_USD, PAYMENTS_ENABLED } from '../config.js'
import { getAccessToken } from '../lib/supabase.js'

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

const card = { background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '12px' }

export default function Upgrade({ onClose }) {
  const { t } = useLang()
  const { user, signInWithGoogle } = useAuth()
  const { refreshPro } = usePro()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const ppRef = useRef(null)

  async function freeTrial() {
    if (!user) { signInWithGoogle?.(); return }
    setBusy(true); setError('')
    try {
      const token = await getAccessToken()
      const res = await fetch(`${FN_URL}/grant-pro`, { method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (!res.ok || !data.pro) throw new Error(data.error || 'Could not start trial')
      await refreshPro()
      setDone(true)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function stripeCheckout() {
    if (!user) { signInWithGoogle?.(); return }
    setBusy(true); setError('')
    try {
      const token = await getAccessToken()
      const res = await fetch(`${FN_URL}/create-checkout`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ returnTo: window.location.href.split('?')[0] }),
      })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout failed')
      window.location.href = data.url
    } catch (e) { setError(e.message); setBusy(false) }
  }

  // Render PayPal buttons when signed in (and payments are enabled).
  useEffect(() => {
    if (!PAYMENTS_ENABLED || !user || done || !PAYPAL_CLIENT_ID || !ppRef.current) return
    let mounted = true
    loadPayPal().then(paypal => {
      if (!mounted || !ppRef.current) return
      ppRef.current.innerHTML = ''
      paypal.Buttons({
        style: { layout: 'horizontal', height: 40, tagline: false },
        createOrder: (_d, actions) => actions.order.create({
          purchase_units: [{ amount: { value: Number(PRO_PRICE_USD).toFixed(2) }, description: 'Career Coach Pro — lifetime' }],
        }),
        onApprove: async (d, actions) => {
          try { await actions.order.capture() } catch {}
          setBusy(true)
          try {
            const token = await getAccessToken()
            const res = await fetch(`${FN_URL}/paypal-verify`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ orderID: d.orderID }),
            })
            const data = await res.json()
            if (!res.ok || !data.pro) throw new Error(data.error || 'Verification failed')
            await refreshPro()
            setDone(true)
          } catch (e) { setError(e.message) } finally { setBusy(false) }
        },
        onError: () => setError(t('PayPal error — please try again.')),
      }).render(ppRef.current)
    }).catch(() => setError(t('Could not load PayPal.')))
    return () => { mounted = false }
  }, [user, done])

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" style={{ background: 'rgba(20,12,6,0.6)' }} onClick={onClose}>
      <div style={card} className="w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: '#fbbf24', color: '#2c1f14' }}>Pro</span>
            <h2 className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '24px', color: 'var(--text-primary)' }}>Career Coach Pro</h2>
          </div>
          <button onClick={onClose} aria-label={t('Close')} style={{ color: 'var(--text-muted)' }}><X className="w-5 h-5" /></button>
        </div>

        {done ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center mb-3" style={{ background: '#dcfce7' }}>
              <Check className="w-6 h-6" style={{ color: '#15803d' }} />
            </div>
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{t("You're Pro! 🎉")}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{t('Everything is unlocked, forever.')}</p>
            <button onClick={onClose} className="mt-4 px-5 py-2 rounded-lg text-sm font-semibold" style={{ background: '#92400e', color: '#fef9ec' }}>{t('Let’s go')}</button>
          </div>
        ) : (
          <>
            <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
              {t('One payment, yours forever. Unlock:')}
            </p>
            <ul className="text-sm space-y-1.5 mb-4" style={{ color: 'var(--text-primary)' }}>
              {[t('Résumé Builder'), t('Website Builder'), t('Recruiter Mode')].map(f => (
                <li key={f} className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" style={{ color: '#92400e' }} /> {f}</li>
              ))}
            </ul>
            <div className="text-center mb-4">
              <span className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>${PRO_PRICE_USD}</span>
              <span className="text-sm ml-1" style={{ color: 'var(--text-muted)' }}>{t('once · lifetime')}</span>
            </div>

            <div className="space-y-2.5">
              {/* Launch promo — free unlock, for now */}
              <button onClick={freeTrial} disabled={busy} className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50" style={{ background: '#92400e', color: '#fef9ec' }}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : '🎁'} {t('Free trial on me')}
              </button>

              {PAYMENTS_ENABLED && (
                <>
                  <button onClick={stripeCheckout} disabled={busy} className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50" style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-input)' }}>
                    <CreditCard className="w-4 h-4" /> {t('Pay by card / PIX')}
                  </button>
                  {user && PAYPAL_CLIENT_ID && <div ref={ppRef} />}
                </>
              )}

              <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
                {PAYMENTS_ENABLED
                  ? (user ? t('Secure checkout via Stripe & PayPal.') : t('You’ll sign in first.'))
                  : t('Free for everyone during launch — card & PayPal coming soon.')}
              </p>
            </div>
            {error && <p className="text-xs mt-3 text-center" style={{ color: '#b91c1c' }}>{error}</p>}
          </>
        )}
      </div>
    </div>
  )
}
