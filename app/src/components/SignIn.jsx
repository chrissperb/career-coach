import { useEffect } from 'react'
import { X, Check, LogOut } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { useLang } from '../i18n.jsx'

// Sign in to sync — replaces the old BYO-key/provider/model settings page.
// Sync across devices, Google + Apple only. When already signed in, shows the
// account + a sign-out control.
// Recreates design_handoff_navigation_revamp/prototype/SignIn.jsx.

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.6 2.4 30.1 0 24 0 14.6 0 6.4 5.4 2.6 13.2l7.9 6.1C12.3 13.2 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 3-2.2 5.5-4.7 7.2l7.3 5.7c4.3-3.9 6.8-9.7 6.8-17.4z" />
      <path fill="#FBBC05" d="M10.5 28.3c-.5-1.4-.7-2.9-.7-4.3s.3-2.9.7-4.3l-7.9-6.1C1 16.7 0 20.2 0 24s1 7.3 2.6 10.4l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.1 0 11.3-2 15-5.5l-7.3-5.7c-2 1.4-4.7 2.3-7.7 2.3-6.3 0-11.7-3.7-13.5-9.8l-7.9 6.1C6.4 42.6 14.6 48 24 48z" />
    </svg>
  )
}
function AppleLogo() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.04c-.03-2.6 2.13-3.85 2.23-3.91-1.22-1.78-3.11-2.02-3.78-2.05-1.61-.16-3.14.95-3.96.95-.81 0-2.07-.93-3.4-.9-1.75.03-3.36 1.02-4.26 2.58-1.82 3.16-.47 7.84 1.3 10.41.86 1.26 1.89 2.67 3.24 2.62 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.39.81 1.4-.03 2.29-1.28 3.15-2.55.99-1.46 1.4-2.88 1.42-2.95-.03-.01-2.72-1.04-2.75-4.13M14.54 4.4c.72-.87 1.2-2.08 1.07-3.29-1.03.04-2.28.69-3.02 1.56-.66.77-1.24 2-1.08 3.18 1.15.09 2.32-.58 3.03-1.45" />
    </svg>
  )
}

const BTN = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  width: '100%', padding: '13px', borderRadius: 'var(--radius-md)',
  fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600,
}

export default function SignIn({ onClose }) {
  const { t } = useLang()
  const { user, enabled, signInWithGoogle, signInWithApple, signOut } = useAuth()

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="relative text-center"
        style={{ width: 'min(400px, 100%)', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)', padding: '34px 30px' }}>
        <button onClick={onClose} className="absolute flex items-center justify-center hover:opacity-80" style={{ top: 16, right: 16, width: 32, height: 32, borderRadius: '50%', background: 'transparent', color: 'var(--text-secondary)' }} aria-label={t('Close')}>
          <X style={{ width: 17, height: 17 }} />
        </button>
        <div className="flex items-center justify-center mx-auto" style={{ width: 52, height: 52, borderRadius: 'var(--radius-md)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 26, marginBottom: 16 }}>CC</div>

        {user ? (
          <>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)' }}>{t('You’re all synced')}</h2>
            <p style={{ margin: '0 0 8px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{name}</p>
            <div className="inline-flex items-center gap-1.5" style={{ marginBottom: 24, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--data-green)' }}>
              <Check style={{ width: 14, height: 14 }} /> {t('Your analyses, résumés, and prep sync across devices')}
            </div>
            <button onClick={async () => { await signOut(); onClose() }} style={{ ...BTN, background: 'var(--surface-input)', border: '1px solid var(--border-card)', color: 'var(--text-primary)' }}>
              <LogOut style={{ width: 16, height: 16 }} /> {t('Sign out')}
            </button>
          </>
        ) : (
          <>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)' }}>{t('Sync across devices')}</h2>
            <p style={{ margin: '0 0 24px', fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {t('Sign in to keep your analyses, résumés, and prep in sync everywhere. Free — no API key needed.')}
            </p>
            <div className="flex flex-col" style={{ gap: 10 }}>
              <button onClick={signInWithGoogle} style={{ ...BTN, background: '#fff', color: '#1f1f1f', border: '1px solid var(--border-card)' }}><GoogleG /> {t('Continue with Google')}</button>
              {/* Apple OAuth isn't wired up yet — greyed out so it reads as coming
                  soon and never triggers an error. (Re-enable: onClick=signInWithApple,
                  drop disabled.) */}
              <button
                disabled aria-disabled="true"
                title={t('Coming soon')}
                style={{ ...BTN, position: 'relative', background: 'var(--surface-input)', color: 'var(--text-muted)', border: '1px solid var(--border-card)', cursor: 'not-allowed', opacity: 0.7 }}
              >
                <AppleLogo /> {t('Continue with Apple')}
                <span style={{ position: 'absolute', right: 12, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 6px', borderRadius: 6, background: 'var(--surface-card)', color: 'var(--text-muted)', border: '1px solid var(--border-card)' }}>{t('Soon')}</span>
              </button>
            </div>
            {!enabled && (
              <p style={{ margin: '14px 0 0', fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'var(--text-muted)' }}>{t('Sync isn’t configured in this environment.')}</p>
            )}
            <p style={{ margin: '20px 0 0', fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('By continuing you agree to the Terms and Privacy Policy.')}</p>
          </>
        )}
      </div>
    </div>
  )
}
