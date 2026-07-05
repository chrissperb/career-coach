import { render as coder } from './coder.js'
import { render as pm } from './pm.js'
import { render as firstTimer } from './firstTimer.js'
import { render as executive } from './executive.js'
import { render as starwars } from './starwars.js'
import { render as marvel } from './marvel.js'
import { render as got } from './got.js'
import { render as f1 } from './f1.js'

// Order follows the product spec: Coder, PM, First-timer, Executive, + themed.
// `variants` (optional) drive an in-chip sub-toggle that reskins the template.
export const SITE_TEMPLATES = [
  { id: 'coder', name: 'Coder', desc: 'Hacker / terminal', render: coder },
  { id: 'pm', name: 'PM', desc: 'Elegant career journey', render: pm },
  { id: 'firstTimer', name: 'First-timer', desc: 'Stanford / collegiate', render: firstTimer },
  { id: 'executive', name: 'Executive', desc: 'Senior leadership', render: executive },
  { id: 'starwars', name: 'Star Wars', desc: 'From a galaxy far far away', render: starwars,
    variants: [{ id: 'jedi', label: 'Jedi Order', on: '#1e3a8a' }, { id: 'empire', label: 'Empire', on: '#7f1d1d' }] },
  { id: 'marvel', name: 'Comic Books', desc: 'Show your super powers', render: marvel,
    variants: [{ id: 'marvel', label: 'Marvel Universe', on: '#e62429' }, { id: 'dc', label: 'DC Comics', on: '#1e5fd6' }] },
  { id: 'got', name: 'Game of Thrones', desc: 'Claim the Iron Throne', render: got,
    variants: [{ id: 'stark', label: 'House Stark', on: '#3a4a5a' }, { id: 'targaryen', label: 'House Targaryen', on: '#8a1212' }] },
  { id: 'f1', name: 'Drive to Survive', desc: 'Formula 1 themed', render: f1,
    variants: [{ id: 'mclaren', label: 'McLaren', on: '#ff8000' }, { id: 'ferrari', label: 'Ferrari', on: '#dc0000' }, { id: 'apxgp', label: 'APXGP', on: '#b8860b' }] },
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
