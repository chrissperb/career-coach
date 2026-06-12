// Derive readable names from the URLs people paste into the Prep Package, so the
// same logic is shared by the package and the interview tracker.

// "linkedin.com/in/cecilia-zeppa-1234" → "Cecilia Zeppa"
export function nameFromLinkedIn(url) {
  if (!url) return ''
  const m = url.match(/\/in\/([^/?#]+)/i)
  if (!m) return ''
  return decodeURIComponent(m[1])
    .replace(/-+[0-9a-f]{3,}$/i, '')
    .replace(/-/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase())
}

// "https://www.altria.com/about" → "Altria"
export function nameFromDomain(url) {
  if (!url) return ''
  try {
    const u = /^https?:\/\//i.test(url) ? url : `https://${url}`
    const core = new URL(u).hostname.replace(/^www\./, '').split('.')[0]
    return core.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  } catch { return '' }
}
