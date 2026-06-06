import { useState, useEffect } from 'react'
import { X, KeyRound, Lock, Unlock, Check, AlertCircle, ExternalLink, LogOut } from 'lucide-react'
import { PROVIDER_ORDER, getProvider } from '../lib/providers/index.js'
import { useSettings } from '../settings.jsx'
import { useAuth } from '../auth.jsx'
import { encryptSecret, decryptSecret, cryptoSupported } from '../lib/crypto.js'
import { loadSecret, saveSecret } from '../lib/secrets.js'
import { useLang } from '../i18n.jsx'

const card = {
  backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px',
}
const inkInput = {
  background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px',
  color: 'var(--text-primary)', outline: 'none',
}

export default function Settings({ onClose }) {
  const { t } = useLang()
  const { user, enabled, signInWithGoogle, signOut } = useAuth()
  const { provider, model, hasKey, setProvider, setModel, setLocalKey, setSessionKey, clearKeys } = useSettings()
  const p = getProvider(provider)

  const [key, setKey] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [savedRow, setSavedRow] = useState(null)
  const [status, setStatus] = useState(null) // { type:'ok'|'err', msg }
  const [busy, setBusy] = useState(false)

  // When signed in, load any saved (encrypted) secret to know provider/model + lock state.
  useEffect(() => {
    if (!user) { setSavedRow(null); return }
    loadSecret().then(row => {
      if (row) { setSavedRow(row); setProvider(row.provider); setModel(row.model) }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const locked = !!savedRow && !hasKey

  async function saveToAccount() {
    if (!key.trim() || passphrase.length < 6) {
      setStatus({ type: 'err', msg: t('Enter your key and a passphrase (min 6 characters).') }); return
    }
    setBusy(true)
    try {
      const enc = await encryptSecret(key.trim(), passphrase)
      await saveSecret({ provider, model, ...enc })
      setSessionKey(key.trim())
      setSavedRow({ provider, model, key_ciphertext: enc.ciphertext, key_iv: enc.iv, key_salt: enc.salt })
      setKey(''); setPassphrase('')
      setStatus({ type: 'ok', msg: t('Saved to your account and unlocked on this device.') })
    } catch (e) { setStatus({ type: 'err', msg: e.message }) } finally { setBusy(false) }
  }

  function saveLocal() {
    if (!key.trim()) return
    setLocalKey(key.trim()); setKey('')
    setStatus({ type: 'ok', msg: t('Saved on this device.') })
  }

  async function unlock() {
    if (!savedRow || !passphrase) return
    setBusy(true)
    try {
      const k = await decryptSecret(
        { ciphertext: savedRow.key_ciphertext, iv: savedRow.key_iv, salt: savedRow.key_salt }, passphrase)
      setSessionKey(k); setPassphrase('')
      setStatus({ type: 'ok', msg: t('Unlocked on this device.') })
    } catch { setStatus({ type: 'err', msg: t('Wrong passphrase — try again.') }) } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ background: 'rgba(20,12,6,0.6)' }} onClick={onClose}>
      <div style={card} className="w-full max-w-md max-h-[90vh] overflow-y-auto p-5" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '24px', color: 'var(--text-primary)' }}>
            {t('Settings')}
          </h2>
          <button onClick={onClose} aria-label={t('Close')} style={{ color: 'var(--text-muted)' }}><X className="w-5 h-5" /></button>
        </div>

        {/* Provider */}
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('AI Provider')}</label>
        <div className="grid grid-cols-2 gap-1.5 mb-4">
          {PROVIDER_ORDER.map(id => {
            const active = provider === id
            return (
              <button key={id} onClick={() => setProvider(id)}
                className="px-2 py-2 rounded-lg text-xs font-medium transition-all text-center"
                style={active ? { background: '#92400e', color: '#fef9ec' } : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' }}>
                {getProvider(id).label}
              </button>
            )
          })}
        </div>

        {/* Model */}
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('Model')}</label>
        <select value={model} onChange={e => setModel(e.target.value)} className="w-full text-sm px-3 py-2 mb-4" style={inkInput}>
          {p.models.map(m => <option key={m} value={m}>{m}</option>)}
        </select>

        {/* Active-key status */}
        <div className="flex items-center gap-2 mb-4 text-xs" style={{ color: hasKey ? '#15803d' : 'var(--text-muted)' }}>
          {hasKey ? <><Check className="w-4 h-4" /> {t('A key is active for {provider}.', { provider: p.label })}</>
                  : <><KeyRound className="w-4 h-4" /> {t('No key yet — add one below, or use the free trial.')}</>}
        </div>

        {/* Unlock (signed in, saved-but-locked) */}
        {locked && (
          <div style={{ ...card, background: 'var(--bg-tint)', borderColor: 'var(--border-tint)' }} className="p-3 mb-4">
            <div className="flex items-center gap-1.5 mb-2 text-sm font-semibold" style={{ color: 'var(--text-tint)' }}>
              <Lock className="w-4 h-4" /> {t('Unlock your saved key')}
            </div>
            <input type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} placeholder={t('Passphrase')}
              onKeyDown={e => e.key === 'Enter' && unlock()} className="w-full text-sm px-3 py-2 mb-2" style={inkInput} />
            <button onClick={unlock} disabled={busy} className="w-full py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              style={{ background: '#92400e', color: '#fef9ec' }}><Unlock className="w-4 h-4" /> {t('Unlock')}</button>
          </div>
        )}

        {/* Key entry */}
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>
          {t('{provider} API key', { provider: p.label })}
        </label>
        <input type="password" value={key} onChange={e => setKey(e.target.value)} placeholder={p.keyHint}
          className="w-full text-sm px-3 py-2" style={inkInput} />
        <a href={p.keysUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs mt-1.5 mb-4" style={{ color: '#0369a1' }}>
          {t('Get a key')} <ExternalLink className="w-3 h-3" />
        </a>

        {/* Save options */}
        {enabled && user ? (
          <div style={card} className="p-3 mb-3">
            <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>{t('Save encrypted to your account so it syncs across devices.')}</p>
            <input type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} placeholder={t('Passphrase (you alone know this)')}
              className="w-full text-sm px-3 py-2 mb-2" style={inkInput} />
            <button onClick={saveToAccount} disabled={busy || !cryptoSupported} className="w-full py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              style={{ background: '#92400e', color: '#fef9ec' }}><Lock className="w-4 h-4" /> {t('Save to my account (encrypted)')}</button>
            <button onClick={saveLocal} className="w-full mt-1.5 text-xs underline" style={{ color: 'var(--text-muted)' }}>{t('Or just use it on this device')}</button>
          </div>
        ) : (
          <div style={card} className="p-3 mb-3">
            <button onClick={saveLocal} className="w-full py-2 rounded-lg text-sm font-semibold" style={{ background: '#92400e', color: '#fef9ec' }}>
              {t('Save on this device')}
            </button>
            {enabled && (
              <button onClick={signInWithGoogle} className="w-full mt-2 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-primary)' }}>
                {t('Sign in with Google to sync across devices')}
              </button>
            )}
          </div>
        )}

        {/* Zero-knowledge note */}
        <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-muted)' }}>
          {t('Your key is encrypted in your browser with your passphrase before it is saved — we only ever store unreadable ciphertext. There is no recovery: forget the passphrase and you re-enter the key.')}
        </p>

        {/* Status */}
        {status && (
          <p className="text-xs flex items-center gap-1.5 mb-3" style={{ color: status.type === 'ok' ? '#15803d' : '#b91c1c' }}>
            {status.type === 'ok' ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />} {status.msg}
          </p>
        )}

        {/* Account footer */}
        {enabled && user && (
          <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}>
            <span className="truncate">{user.email}</span>
            <button onClick={() => { clearKeys(); signOut() }} className="inline-flex items-center gap-1 hover:opacity-80 shrink-0"><LogOut className="w-3.5 h-3.5" /> {t('Sign out')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
