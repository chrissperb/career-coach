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

export function renderSite(id, site, opts) {
  const t = SITE_TEMPLATES.find(x => x.id === id) || SITE_TEMPLATES[0]
  return t.render(site, opts)
}
