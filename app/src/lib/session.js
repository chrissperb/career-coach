// Active model settings — the source of truth read by lib/api.js (non-React).
// The React Settings context (settings.jsx) mirrors and mutates this.
//
//   provider/model → localStorage (device preference; also synced to account)
//   local BYO key  → localStorage cc_key_<provider> (persists on this device)
//   account key    → sessionStorage (decrypted on unlock; gone when the tab closes)

import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { DEFAULT_PROVIDER, getProvider } from './providers/index.js'

const LS_PROVIDER = 'cc_provider'
const LS_MODEL = 'cc_model'
const SS_KEY = 'cc_session_key' // decrypted key for the current session (account unlock)
const localKeyName = p => `cc_key_${p}`

const ls = {
  get: k => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} },
}
const ss = {
  get: k => { try { return sessionStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v) } catch {} },
}

export function getProviderId() {
  return ls.get(LS_PROVIDER) || DEFAULT_PROVIDER
}

export function getModel() {
  const p = getProvider(getProviderId())
  const m = ls.get(LS_MODEL)
  return m && p.models.includes(m) ? m : p.defaultModel
}

// Active key: account-unlocked session key wins, then a device-local key for this
// provider, then the legacy Anthropic key from before multi-provider.
export function getActiveKey() {
  const p = getProviderId()
  return ss.get(SS_KEY) || ls.get(localKeyName(p)) ||
    (p === 'anthropic' ? ls.get('anthropic_api_key') || '' : '')
}

export function setProviderId(id) {
  ls.set(LS_PROVIDER, id)
  const p = getProvider(id)
  if (!p.models.includes(ls.get(LS_MODEL))) ls.set(LS_MODEL, p.defaultModel)
}

export function setModel(m) { ls.set(LS_MODEL, m) }

// Device-local key for the active provider (persists across reloads on this device).
export function setLocalKey(key) { ls.set(localKeyName(getProviderId()), key || null) }

// Session key from an account unlock (zero-knowledge); not persisted to disk.
export function setSessionKey(key) { ss.set(SS_KEY, key || null) }

// Wipe any in-memory/device key (sign-out or lock).
export function clearKeys() {
  ss.set(SS_KEY, null)
}

export function activePath() {
  if (IS_LOCAL) return 'local'
  if (getActiveKey()) return 'direct'
  if (TRIAL_URL) return 'trial'
  return 'none'
}
