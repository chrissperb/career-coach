// ── Environment & backend endpoints ───────────────────────────────────────────

export const IS_LOCAL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

// Supabase (Auth + DB + the free-trial Edge Function). Both values are public/safe
// to ship — Row Level Security does the protecting.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Edge Function base + the free-tier trial proxy.
export const FN_URL = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1` : ''
export const TRIAL_URL = FN_URL ? `${FN_URL}/trial` : ''

// Payments (public values). Stripe checkout is created server-side; PayPal needs
// its client id in the browser SDK.
export const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || ''
export const PRO_PRICE_USD = 5

// Flip to 'true' (build var) once Stripe/PayPal are wired. Until then the Upgrade
// modal shows only the free unlock, no broken pay buttons.
export const PAYMENTS_ENABLED = import.meta.env.VITE_PAYMENTS_ENABLED === 'true'

// Free-tier limits — mirrored in the Edge Function, shown in the UI for transparency.
export const FREE_ANALYSES_PER_DAY = 3
