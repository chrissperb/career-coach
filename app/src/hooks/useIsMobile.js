import { useSyncExternalStore } from 'react'

// The single source of truth for "is this a phone-sized viewport".
//
// We deliberately reuse the app's existing mobile/desktop divider — the same
// 640px line the header already switches on (flex-col below `sm`, the inline
// picker's `sm:hidden`). At ≥640px `useIsMobile()` is false, so the untouched
// desktop shell renders exactly as before; below it, the native mobile shell
// takes over. Phones in portrait (390–430px) are always mobile; a landscape
// phone (~840px) gets the desktop layout, which is fine at that width.
//
// useSyncExternalStore reads matchMedia synchronously on mount, so there's no
// first-paint flash of the wrong shell.
const QUERY = '(max-width: 639px)'

function subscribe(callback) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

function getSnapshot() {
  return window.matchMedia(QUERY).matches
}

// Server / pre-hydration default: assume desktop (never render mobile chrome
// for a non-browser environment).
function getServerSnapshot() {
  return false
}

export default function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
