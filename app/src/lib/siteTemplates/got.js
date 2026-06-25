// "Game of Thrones" — medieval-fantasy houses. A `variant` toggle swaps between
// HOUSE STARK (icy north, "Winter is Coming", direwolf) and HOUSE TARGARYEN
// (black/red/gold, "Fire and Blood", dragon). render(site, { photo, variant }).
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'got', name: 'Game of Thrones' }

const HOUSES = {
  stark: {
    sigil: '🐺', house: 'House Stark', words: 'Winter is Coming',
    bg: '#0d1117', panel: '#141b25', fg: '#cdd7e2', muted: '#7e8b9b', accent: '#a9c7dd', accent2: '#eaf1f7',
    line: 'rgba(169,199,221,.22)', glow1: 'rgba(169,199,221,.10)', glow2: 'rgba(120,150,180,.06)',
    labels: { about: 'Lineage', highlights: 'Deeds of the North', experience: 'Campaigns', projects: 'Holdings', skills: 'Arms & Skills', education: 'Training' },
  },
  targaryen: {
    sigil: '🐉', house: 'House Targaryen', words: 'Fire and Blood',
    bg: '#0f0707', panel: '#1b0e0e', fg: '#e8d8c9', muted: '#9c8579', accent: '#c0392b', accent2: '#d4af37',
    line: 'rgba(212,175,55,.24)', glow1: 'rgba(192,57,43,.14)', glow2: 'rgba(212,175,55,.07)',
    labels: { about: 'Bloodline', highlights: 'Conquests', experience: 'Campaigns', projects: 'Hoard', skills: 'Powers', education: 'Training' },
  },
}

export function render(s = {}, { photo = null, variant = 'stark' } = {}) {
  const H = HOUSES[variant] || HOUSES.stark
  const L = H.labels
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('')
  const hi = (s.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')
  const exp = (s.experience || []).map(j => `
    <article class="entry">
      <div class="entry-head"><h3>${esc(j.role)}</h3><span class="when">${esc(j.dates)}</span></div>
      <div class="org">${esc(j.company)}</div>
      <p>${esc(j.summary)}</p>
    </article>`).join('')
  const projects = (s.projects || []).map(p => `<article class="card"><h4>${esc(p.name)}</h4><p>${esc(p.blurb)}</p></article>`).join('')
  const skills = (s.skills || []).map(sk => `<span class="chip">${esc(sk)}</span>`).join('')
  const edu = (s.education || []).map(e => `<div class="edu"><strong>${esc(e.degree)}</strong><span>${esc(e.school)}${e.year ? ' · ' + esc(e.year) : ''}</span></div>`).join('')
  const section = (label, inner) => inner ? `<section class="sec"><h2><span class="rune">✦</span>${label}<span class="rune">✦</span></h2>${inner}</section>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=EB+Garamond:ital,wght@0,400;0,500;1,400&display=swap" rel="stylesheet">
<style>
:root{--bg:${H.bg};--panel:${H.panel};--fg:${H.fg};--muted:${H.muted};--accent:${H.accent};--accent2:${H.accent2};--line:${H.line};}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--fg);font-family:'EB Garamond',Georgia,serif;font-size:18px;line-height:1.75;overflow-x:hidden}
body::before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
  background:radial-gradient(900px 520px at 50% -8%,${H.glow1},transparent 62%),radial-gradient(700px 500px at 12% 108%,${H.glow2},transparent 60%)}
.wrap{position:relative;z-index:1;max-width:820px;margin:0 auto;padding:0 26px 90px}
header{min-height:82vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:14px;padding:70px 0 40px}
.sigil{font-size:64px;line-height:1;filter:drop-shadow(0 6px 18px rgba(0,0,0,.5))}
.avatar{width:106px;height:106px;border-radius:50%;object-fit:cover;border:2px solid var(--accent);box-shadow:0 0 26px ${H.glow1}}
.words{font-family:'Cinzel',serif;letter-spacing:.42em;text-transform:uppercase;color:var(--accent);font-size:13px;padding-left:.42em}
.house{font-family:'Cinzel',serif;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);font-size:12px}
h1{font-family:'Cinzel',serif;font-weight:700;font-size:clamp(38px,8vw,72px);line-height:1.04;letter-spacing:.01em;color:var(--accent2);text-shadow:0 2px 30px rgba(0,0,0,.5)}
.headline{font-family:'Cinzel',serif;font-size:clamp(16px,3vw,20px);letter-spacing:.16em;text-transform:uppercase;color:var(--fg)}
.tagline{max-width:560px;color:var(--muted);font-style:italic;font-size:18px}
.sec{margin-top:54px;animation:rise .7s ease both}
.sec h2{font-family:'Cinzel',serif;font-weight:600;font-size:24px;letter-spacing:.16em;text-transform:uppercase;color:var(--accent2);text-align:center;
  display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:22px}
.sec h2::before,.sec h2::after{content:"";height:1px;flex:1;max-width:120px;background:linear-gradient(90deg,transparent,var(--line),transparent)}
.rune{color:var(--accent);font-size:14px}
.about{font-size:20px;color:var(--fg);max-width:640px;margin:0 auto;text-align:center}
ul{list-style:none;display:grid;gap:11px;max-width:660px;margin:0 auto}
ul li{position:relative;padding-left:26px;color:var(--fg)}
ul li::before{content:"⚔";position:absolute;left:0;color:var(--accent)}
.entry{border-left:2px solid var(--line);padding:2px 0 16px 22px;margin-bottom:6px}
.entry-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.entry h3{font-family:'Cinzel',serif;font-size:20px;letter-spacing:.05em;color:var(--accent2)}
.entry .org{color:var(--accent);font-weight:500;margin:.05em 0 .35em}
.entry .when{color:var(--muted);font-size:14px;white-space:nowrap;font-style:italic}
.entry p{color:var(--fg)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:18px}
.card h4{font-family:'Cinzel',serif;font-size:17px;letter-spacing:.06em;color:var(--accent);margin-bottom:6px}
.chips{display:flex;flex-wrap:wrap;gap:9px;justify-content:center}
.chip{font-family:'Cinzel',serif;letter-spacing:.1em;text-transform:uppercase;font-size:12px;color:var(--accent2);border:1px solid var(--line);border-radius:3px;padding:6px 13px;background:var(--panel)}
.edu{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line);max-width:660px;margin:0 auto}
.edu span{color:var(--muted)}
.contact{margin-top:62px;text-align:center;border-top:1px solid var(--line);padding-top:28px}
.contact .who{font-family:'Cinzel',serif;font-size:22px;letter-spacing:.18em;text-transform:uppercase;color:var(--accent2)}
.contact .meta{color:var(--muted);margin:6px 0 14px;font-style:italic}
.links{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.links a{font-family:'Cinzel',serif;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);font-size:13px;text-decoration:none;border:1px solid var(--accent);border-radius:4px;padding:8px 18px;transition:background .2s,color .2s}
.links a:hover{background:var(--accent);color:var(--bg)}
@keyframes rise{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
</style></head><body>
<div class="wrap">
  <header>
    ${photo ? `<img class="avatar" src="${photo}" alt=""/>` : `<div class="sigil">${H.sigil}</div>`}
    <div class="house">${H.house}</div>
    <h1>${esc(s.name)}</h1>
    <div class="words">${H.words}</div>
    ${s.headline ? `<div class="headline">${esc(s.headline)}</div>` : ''}
    ${s.tagline ? `<p class="tagline">"${esc(s.tagline)}"</p>` : ''}
  </header>
  ${s.about ? section(L.about, `<p class="about">${esc(s.about)}</p>`) : ''}
  ${hi ? section(L.highlights, `<ul>${hi}</ul>`) : ''}
  ${exp ? section(L.experience, exp) : ''}
  ${projects ? section(L.projects, `<div class="grid">${projects}</div>`) : ''}
  ${skills ? section(L.skills, `<div class="chips">${skills}</div>`) : ''}
  ${edu ? section(L.education, edu) : ''}
  <div class="contact">
    <div class="who">${esc(s.name)}</div>
    <div class="meta">${esc(s.contact?.email || '')}${s.contact?.location ? ' · ' + esc(s.contact.location) : ''}</div>
    ${links ? `<div class="links">${links}</div>` : ''}
  </div>
</div></body></html>`
}
