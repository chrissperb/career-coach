import { render as coder } from './coder.js'
import { render as pm } from './pm.js'
import { render as firstTimer } from './firstTimer.js'
import { render as executive } from './executive.js'
import { render as starwars } from './starwars.js'
import { render as marvel } from './marvel.js'

// Order follows the product spec: Coder, PM, First-timer, Executive, + themed.
export const SITE_TEMPLATES = [
  { id: 'coder', name: 'Coder', desc: 'Hacker / terminal', render: coder },
  { id: 'pm', name: 'PM', desc: 'Elegant career journey', render: pm },
  { id: 'firstTimer', name: 'First-timer', desc: 'Ivy League / Academic', render: firstTimer },
  { id: 'executive', name: 'Executive', desc: 'Senior leadership', render: executive },
  { id: 'starwars', name: 'Star Wars', desc: 'From a galaxy far far away', render: starwars },
  { id: 'marvel', name: 'Marvel Universe', desc: 'Comic Books', render: marvel },
]

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

// Career Coach share banner — gives shared links a nice large preview card.
const SHARE_BANNER = 'https://fefoabreu.me/career-coach/og-image.png'

// Open Graph + Twitter tags so a shared link renders a rich preview (name +
// headline + banner) on LinkedIn, X, WhatsApp, etc. Injected for every template.
export function shareMetaTags(site = {}) {
  const name = site.name || 'Personal Website'
  const title = site.headline ? `${name} — ${site.headline}` : name
  const desc = (site.tagline || site.about || `${name} — personal website`).replace(/\s+/g, ' ').trim().slice(0, 200)
  return [
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${SHARE_BANNER}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${SHARE_BANNER}" />`,
  ].join('\n')
}

// Inject share tags into a finished HTML doc, unless it already declares its own.
export function withShareMeta(html, site) {
  if (!html || /property=["']og:title/i.test(html) || !html.includes('</head>')) return html
  return html.replace('</head>', `${shareMetaTags(site)}\n</head>`)
}

export function renderSite(id, site, opts) {
  const t = SITE_TEMPLATES.find(x => x.id === id) || SITE_TEMPLATES[0]
  return withShareMeta(t.render(site, opts), site)
}
