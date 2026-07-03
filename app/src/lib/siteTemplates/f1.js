// "Drive to Survive" — Formula 1. A `variant` toggle swaps team liveries:
// McLAREN (papaya orange), FERRARI (rosso red), APXGP (the F1 movie's
// black-and-gold). The candidate IS the team's race driver — the hero leads
// with the team name and seats them in the car. Carbon-fibre dark, racing
// slants, telemetry mono. render(site, { photo, variant }) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'f1', name: 'Drive to Survive' }

const TEAMS = {
  mclaren: { team: 'McLaren', accent: '#ff8000', accent2: '#00a551', bg: '#14141b', panel: '#1c1c26', fg: '#e7e9ef', muted: '#8b8e9c', num: '12' },
  ferrari: { team: 'Scuderia Ferrari', accent: '#dc0000', accent2: '#ffffff', bg: '#120e0e', panel: '#1d1717', fg: '#ececec', muted: '#9a8d8d', num: '01' },
  apxgp:   { team: 'APXGP', accent: '#d4af37', accent2: '#3b4658', bg: '#0a0a0d', panel: '#15151b', fg: '#e9e7df', muted: '#8a8780', num: '11' },
}
const LABELS = { about: 'Driver Profile', highlights: 'Race Wins', experience: 'Grid History', projects: 'Garage', skills: 'Setup', education: 'Academy' }

export function render(s = {}, { photo = null, variant = 'mclaren' } = {}) {
  const F = TEAMS[variant] || TEAMS.mclaren
  const L = LABELS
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
  const section = (label, inner) => inner ? `<section class="sec"><h2><span class="bar"></span>${label}</h2>${inner}</section>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Titillium+Web:wght@300;400;600;700;900&family=Spline+Sans+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--accent:${F.accent};--accent2:${F.accent2};--bg:${F.bg};--panel:${F.panel};--fg:${F.fg};--muted:${F.muted};}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--fg);font-family:'Titillium Web',system-ui,sans-serif;font-weight:300;line-height:1.7;overflow-x:hidden;
  background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.012) 0 2px,transparent 2px 6px)}
.stripe{height:6px;background:linear-gradient(90deg,var(--accent) 0 70%,var(--accent2) 70% 100%)}
.wrap{max-width:880px;margin:0 auto;padding:0 26px 90px}
/* hero */
header{position:relative;min-height:74vh;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:74px 0 40px}
.num{position:absolute;top:40px;right:0;font-family:'Titillium Web';font-weight:900;font-size:clamp(120px,26vw,260px);line-height:.8;color:var(--accent);opacity:.10;letter-spacing:-.04em}
.avatar{width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid var(--accent);box-shadow:0 0 26px rgba(0,0,0,.5)}
.eyebrow{font-family:'Spline Sans Mono',monospace;letter-spacing:.34em;text-transform:uppercase;color:var(--accent);font-size:13px}
h1{font-weight:900;font-size:clamp(48px,11vw,108px);line-height:.9;letter-spacing:-.02em;text-transform:uppercase;color:#fff;font-style:italic}
.headline{font-weight:600;font-size:clamp(17px,3vw,24px);letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.tagline{max-width:560px;color:var(--muted);font-size:17px;margin-top:4px}
/* sections */
.sec{margin-top:50px;position:relative;z-index:1;animation:rise .6s ease both}
.sec h2{font-weight:700;font-size:13px;letter-spacing:.28em;text-transform:uppercase;color:#fff;display:flex;align-items:center;gap:12px;margin-bottom:20px}
.sec h2 .bar{width:34px;height:14px;background:var(--accent);transform:skewX(-20deg);display:inline-block}
.about{font-size:19px;font-weight:400;color:var(--fg);max-width:680px}
ul{list-style:none;display:grid;gap:10px}
ul li{position:relative;padding-left:28px;color:var(--fg)}
ul li::before{content:"▸";position:absolute;left:0;color:var(--accent);font-weight:700}
.entry{border-left:3px solid var(--accent);padding:2px 0 16px 20px;margin-bottom:8px}
.entry-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.entry h3{font-weight:700;font-size:21px;letter-spacing:.01em;color:#fff;text-transform:uppercase;font-style:italic}
.entry .org{color:var(--accent);font-weight:600;margin:.05em 0 .35em;letter-spacing:.02em}
.entry .when{font-family:'Spline Sans Mono',monospace;color:var(--muted);font-size:13px;white-space:nowrap}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.card{background:var(--panel);border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--accent);border-radius:4px;padding:16px;transition:transform .2s}
.card:hover{transform:translateY(-3px)}
.card h4{font-weight:700;font-size:17px;text-transform:uppercase;letter-spacing:.03em;color:var(--accent);margin-bottom:5px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{font-family:'Spline Sans Mono',monospace;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--fg);background:var(--panel);border:1px solid rgba(255,255,255,.12);border-radius:3px;padding:6px 12px}
.edu{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.07)}
.edu span{font-family:'Spline Sans Mono',monospace;color:var(--muted);font-size:14px}
.contact{margin-top:60px;border-top:2px solid var(--accent);padding-top:26px}
.contact .who{font-weight:900;font-size:24px;text-transform:uppercase;font-style:italic;color:#fff}
.contact .meta{font-family:'Spline Sans Mono',monospace;color:var(--muted);margin:6px 0 14px;font-size:14px}
.links{display:flex;gap:12px;flex-wrap:wrap}
.links a{font-family:'Spline Sans Mono',monospace;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);text-decoration:none;border:1px solid var(--accent);padding:8px 16px;transition:background .2s,color .2s}
.links a:hover{background:var(--accent);color:var(--bg)}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
</style></head><body>
<div class="stripe"></div>
<div class="wrap">
  <header>
    <div class="num">${F.num}</div>
    ${photo ? `<img class="avatar" src="${photo}" alt=""/>` : ''}
    <div class="eyebrow">${F.team} · Race Driver</div>
    <h1>${esc(s.name)}</h1>
    ${s.headline ? `<div class="headline">${esc(s.headline)}</div>` : ''}
    ${s.tagline ? `<p class="tagline">${esc(s.tagline)}</p>` : ''}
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
