// Datadog browser observability — RUM (sessions, performance, custom funnel
// actions) + Logs (errors). Thin wrapper so the rest of the app calls track()
// without importing the SDK everywhere. No-ops cleanly when env vars are absent,
// so local dev and PR previews don't need Datadog configured.
//
// The client token + application id are PUBLIC-SAFE (like the Supabase anon key)
// and ship via VITE_ env / repo vars. There is no secret here.
import { datadogRum } from '@datadog/browser-rum'
import { datadogLogs } from '@datadog/browser-logs'

const APP_ID = import.meta.env.VITE_DD_APPLICATION_ID
const TOKEN = import.meta.env.VITE_DD_CLIENT_TOKEN
const SITE = import.meta.env.VITE_DD_SITE || 'datadoghq.com'
const ENV = import.meta.env.VITE_DD_ENV || (import.meta.env.DEV ? 'dev' : 'prod')
const VERSION = import.meta.env.VITE_APP_VERSION || 'v6'

let on = false

export function initAnalytics() {
  if (on || !APP_ID || !TOKEN) return
  try {
    datadogRum.init({
      applicationId: APP_ID,
      clientToken: TOKEN,
      site: SITE,
      service: 'career-coach',
      env: ENV,
      version: VERSION,
      sessionSampleRate: 100,
      sessionReplaySampleRate: 0,
      trackUserInteractions: true,
      trackResources: true,
      trackLongTasks: true,
      defaultPrivacyLevel: 'mask-user-input',
    })
    datadogLogs.init({
      clientToken: TOKEN,
      site: SITE,
      service: 'career-coach',
      env: ENV,
      version: VERSION,
      forwardErrorsToLogs: true,
      sessionSampleRate: 100,
    })
    on = true
  } catch { /* never let telemetry break the app */ }
}

// Record a product funnel event (analysis_run, resume_built, …).
export function track(name, context = {}) {
  try { if (on) datadogRum.addAction(name, context) } catch {}
}

// Associate the session with the signed-in user (anonymized — id + email only).
export function setAnalyticsUser(user) {
  try {
    if (!on) return
    if (user) datadogRum.setUser({ id: user.id, email: user.email })
    else datadogRum.clearUser()
  } catch {}
}
