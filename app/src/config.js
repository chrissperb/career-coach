// ── Environment & backend endpoints ───────────────────────────────────────────

export const IS_LOCAL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

// Supabase (Auth + DB + the free-trial Edge Function). Both values are public/safe
// to ship — Row Level Security does the protecting.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Free-tier trial proxy (operator's key, server-enforced limit).
export const TRIAL_URL = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/trial` : ''

// Free-tier limits — mirrored in the Edge Function, shown in the UI for transparency.
export const FREE_ANALYSES_PER_DAY = 3
