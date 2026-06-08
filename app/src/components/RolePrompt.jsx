import { useState } from 'react'
import { X, Users, Search, Loader2 } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { useLang } from '../i18n.jsx'
import { supabase } from '../lib/supabase.js'

// One-time "are you hiring or job-seeking?" prompt shown once per account after
// sign-in. Picking "hiring" records the user in recruiter_signups, which is what
// puts them in the onboarding/activation agent's funnel (loop #2). Job-seekers
// just dismiss. Fire-and-forget: a failed upsert never blocks the app.
const flagKey = (uid) => `cc_role_${uid}`
const card = { background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '12px' }

export default function RolePrompt({ active = true }) {
  const { t } = useLang()
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const answered = user ? localStorage.getItem(flagKey(user.id)) : '1'
  if (!active || !user || answered || dismissed) return null

  function close() {
    localStorage.setItem(flagKey(user.id), '1')
    setDismissed(true)
  }

  async function pickRecruiter() {
    setBusy(true)
    try {
      await supabase?.from('recruiter_signups').upsert({
        user_id: user.id, email: user.email, source: 'app-role-prompt',
      })
    } catch { /* non-blocking */ }
    setBusy(false)
    close()
  }

  const choice = 'flex items-center gap-3 p-4 rounded-lg border text-left transition hover:opacity-90 disabled:opacity-50'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div style={card} className="relative w-full max-w-md p-6">
        <button onClick={close} className="absolute top-3 right-3 opacity-60 hover:opacity-100" aria-label={t('Close')}>
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold mb-1">{t('Welcome! Quick question')}</h2>
        <p className="text-sm opacity-70 mb-5">{t('What brings you to Career Coach?')}</p>
        <div className="grid gap-3">
          <button onClick={pickRecruiter} disabled={busy} className={choice} style={{ borderColor: 'var(--border-card)' }}>
            {busy ? <Loader2 className="w-5 h-5 animate-spin shrink-0" /> : <Users className="w-5 h-5 shrink-0" />}
            <span>
              <span className="block font-medium">{t("I'm hiring for a team")}</span>
              <span className="block text-xs opacity-60">{t('Screen candidates against your open roles')}</span>
            </span>
          </button>
          <button onClick={close} disabled={busy} className={choice} style={{ borderColor: 'var(--border-card)' }}>
            <Search className="w-5 h-5 shrink-0" />
            <span>
              <span className="block font-medium">{t("I'm job-seeking")}</span>
              <span className="block text-xs opacity-60">{t('Prep for your own applications')}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
