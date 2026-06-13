// URL → clean text extraction, shared by New Analysis (job descriptions / résumés)
// and the Website Builder (design/content reference). Local dev routes through the
// FastAPI backend (handles bot-protected sites + known job-board APIs); production
// uses reader proxies (Jina reads HTML *and* PDFs and is CORS-friendly; allorigins
// is the HTML fallback).
import { IS_LOCAL } from '../config.js'

function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,nav,footer,header,aside,noscript,iframe,svg').forEach(el => el.remove())
  return (doc.body?.textContent || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export async function fetchURLText(url) {
  if (IS_LOCAL) {
    const res = await fetch('/api/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || `Backend error ${res.status}`)
    return data.text
  }

  const withTimeout = (p, ms) => {
    const c = new AbortController()
    const timer = setTimeout(() => c.abort(), ms)
    return { signal: c.signal, done: () => clearTimeout(timer) }
  }

  // 1) r.jina.ai — returns clean text (and extracts PDFs)
  try {
    const w = withTimeout(null, 25000)
    const res = await fetch(`https://r.jina.ai/${url}`, { signal: w.signal })
    w.done()
    if (res.ok) {
      const text = (await res.text()).trim()
      if (text.length >= 80) return text
    }
  } catch { /* fall through */ }

  // 2) allorigins fallback (HTML only)
  const w = withTimeout(null, 18000)
  try {
    const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, { signal: w.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { contents } = await res.json()
    const text = htmlToText(contents || '')
    if (text.length < 80) throw new Error('Very little text found — the page may need a login, or block scrapers. Try uploading a PDF or pasting the text.')
    return text
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The page took too long to respond — try uploading a PDF or pasting the text instead.')
    throw new Error(err.message || 'Could not fetch that URL — try uploading a PDF or pasting the text instead.')
  } finally {
    w.done()
  }
}
