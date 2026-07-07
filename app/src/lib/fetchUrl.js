// URL → clean text extraction, shared by New Analysis (job descriptions / résumés)
// and the Website Builder (design/content reference). Local dev routes through the
// FastAPI backend (handles bot-protected sites + known job-board APIs); production
// fetches server-side through our own trial Edge Function (reliable, CORS-clean),
// with the old reader proxies (r.jina.ai, allorigins) kept as fallbacks — both
// have grown unreliable (Jina 401s anonymous traffic; allorigins times out).
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { trialHeaders } from './api.js'
import { extractPDFText } from './pdf.js'

function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,nav,footer,header,aside,noscript,iframe,svg').forEach(el => el.remove())
  return (doc.body?.textContent || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// Most ATS career pages (iCIMS, Greenhouse, Workday…) render the body via JS but
// still embed a complete JSON-LD JobPosting. Recover the real description from it
// before falling back to scraping visible text (which is often just page chrome).
function jobPostingFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const find = node => {
    if (Array.isArray(node)) { for (const n of node) { const h = find(n); if (h) return h } }
    else if (node && typeof node === 'object') {
      const types = [].concat(node['@type'] || [])
      if (types.includes('JobPosting')) return node
      for (const v of Object.values(node)) { const h = find(v); if (h) return h }
    }
    return null
  }
  for (const el of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let posting
    try { posting = find(JSON.parse(el.textContent)) } catch { continue }
    if (!posting) continue
    const descDoc = new DOMParser().parseFromString(posting.description || '', 'text/html')
    const desc = (descDoc.body?.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    if (desc.length < 200) continue
    const company = typeof posting.hiringOrganization === 'object'
      ? posting.hiringOrganization?.name : posting.hiringOrganization
    const header = [posting.title && `Job Title: ${posting.title}`, company && `Company: ${company}`].filter(Boolean)
    return (header.length ? header.join('\n') + '\n\n' : '') + desc
  }
  return null
}

// Next.js ATS pages (Gupy and friends) ship no JSON-LD but embed the full job in
// __NEXT_DATA__. Deep-search it for a posting-shaped object (long HTML description
// + a title-ish field) and rebuild clean text from it.
function nextDataJobFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const el = doc.getElementById('__NEXT_DATA__')
  if (!el) return null
  let data
  try { data = JSON.parse(el.textContent) } catch { return null }
  const frag = h => htmlToText(String(h || ''))
  const stack = [data]
  const seen = new Set()
  while (stack.length) {
    const node = stack.pop()
    if (!node || typeof node !== 'object' || seen.has(node)) continue
    seen.add(node)
    if (typeof node.description === 'string' && node.description.length >= 200) {
      const desc = frag(node.description)
      if (desc.length >= 200) {
        const title = node.title || node.name
        const company = node.careerPageName || node.companyName
          || (typeof node.careerPage === 'object' ? node.careerPage?.name : null)
          || (typeof node.company === 'object' ? node.company?.name : node.company)
        const extras = [
          node.prerequisites && `Requirements:\n${frag(node.prerequisites)}`,
          node.responsibilities && typeof node.responsibilities === 'string' && `Responsibilities:\n${frag(node.responsibilities)}`,
        ].filter(Boolean)
        const header = [title && `Job Title: ${title}`, company && `Company: ${company}`].filter(Boolean)
        return [header.join('\n'), desc, ...extras].filter(Boolean).join('\n\n')
      }
    }
    stack.push(...Object.values(node))
  }
  return null
}

// The best text we can get out of a fetched HTML document.
function textFromHtml(html) {
  return jobPostingFromHtml(html) || nextDataJobFromHtml(html) || htmlToText(html)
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

  // 1) Our own Edge Function — server-side fetch, reliable and CORS-clean.
  //    Handles HTML (parsed here) and PDF URLs (bytes back through pdf.js).
  if (TRIAL_URL) {
    try {
      const w = withTimeout(null, 30000)
      const res = await fetch(TRIAL_URL, {
        method: 'POST', headers: await trialHeaders(), signal: w.signal,
        body: JSON.stringify({ kind: 'fetch_url', url }),
      })
      w.done()
      if (res.ok) {
        const d = await res.json()
        if (d.kind === 'pdf' && d.b64) {
          const bytes = Uint8Array.from(atob(d.b64), c => c.charCodeAt(0))
          const { text } = await extractPDFText(new Blob([bytes], { type: 'application/pdf' }))
          if (text.trim().length >= 80) return text.trim()
        } else if (d.html) {
          const text = textFromHtml(d.html)
          if (text.length >= 80) return text
        }
      }
    } catch { /* fall through to the reader proxies */ }
  }

  // 2) r.jina.ai (anonymous) — returns clean text (and extracts PDFs)
  try {
    const w = withTimeout(null, 25000)
    const res = await fetch(`https://r.jina.ai/${url}`, { signal: w.signal })
    w.done()
    if (res.ok) {
      const text = (await res.text()).trim()
      if (text.length >= 80) return text
    }
  } catch { /* fall through */ }

  // 3) allorigins fallback (HTML only)
  const w = withTimeout(null, 18000)
  try {
    const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, { signal: w.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { contents } = await res.json()
    const text = textFromHtml(contents || '')
    if (text.length < 80) throw new Error('Very little text found — the page may need a login, or block scrapers. Try uploading a PDF or pasting the text.')
    return text
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The page took too long to respond — try uploading a PDF or pasting the text instead.')
    throw new Error(err.message || 'Could not fetch that URL — try uploading a PDF or pasting the text instead.')
  } finally {
    w.done()
  }
}

// The rescue rail: bot-walled job boards (ZipRecruiter, Indeed, LinkedIn…)
// 403 our plain server fetch, so this asks the Edge Function to load the page
// in a real headless browser instead. Called only after fetchURLText fails —
// the plain fetch stays the fast, free, preferred path.
export async function fetchURLTextRendered(url) {
  if (!TRIAL_URL) throw new Error('Could not fetch that URL — paste the text instead.')
  const res = await fetch(TRIAL_URL, {
    method: 'POST', headers: await trialHeaders(),
    body: JSON.stringify({ kind: 'fetch_url', url, render: true }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Could not fetch that URL — paste the text instead.')
  }
  const d = await res.json()
  if (d.kind === 'text' && d.text?.trim().length >= 80) return d.text.trim()
  if (d.html) {
    const text = textFromHtml(d.html)
    if (text.length >= 80) return text
  }
  throw new Error('Very little text found on that page.')
}
