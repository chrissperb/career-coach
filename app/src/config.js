// ── Environment & backend selection ──────────────────────────────────────────
// Centralizes the logic that was previously duplicated across views.
//
// Three runtime paths:
//   1. IS_LOCAL  → dev FastAPI backend (Claude Code OAuth, no key needed)
//   2. user key  → call Anthropic directly from the browser (unlimited, BYO key)
//   3. otherwise → the Cloudflare Worker proxy (Fernando's key, rate-limited free tier)

export const IS_LOCAL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

// Deployed Cloudflare Worker that proxies to Anthropic with a server-enforced
// free tier. Override at build time with VITE_PROXY_URL. Empty string disables
// the free tier (production then requires a user-supplied key).
export const PROXY_URL = (import.meta.env.VITE_PROXY_URL || '').replace(/\/$/, '')

export const MODEL = 'claude-sonnet-4-6'

// Free-tier limits — mirrored in the Worker, shown in the UI for transparency.
export const FREE_ANALYSES_PER_DAY = 3

const API_KEY_STORAGE = 'anthropic_api_key'

export function getUserKey() {
  try {
    return localStorage.getItem(API_KEY_STORAGE) || ''
  } catch {
    return ''
  }
}

export function setUserKey(key) {
  try {
    if (key) localStorage.setItem(API_KEY_STORAGE, key)
    else localStorage.removeItem(API_KEY_STORAGE)
  } catch {}
}

// Which path will a request take right now?  'local' | 'direct' | 'proxy' | 'none'
export function activePath() {
  if (IS_LOCAL) return 'local'
  if (getUserKey()) return 'direct'
  if (PROXY_URL) return 'proxy'
  return 'none'
}
