// "Comic Books" — bold comic-book. Halftone dots, panel layout, heavy condensed
// display type. render(site, opts) → self-contained HTML. Two variants: the
// original Marvel look (red on aged paper) and DC Comics (the same layout,
// reskinned to DC's darker blue/night branding — colors only, nothing else).
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'marvel', name: 'Comic' }

const THEMES = {
  marvel: { accent: '#e62429', ink: '#0b0b0d', paper: '#f4f1e9', gold: '#f5b324', text: '#0b0b0d', dot: '#0b0b0d' },
  dc:     { accent: '#1e5fd6', ink: '#05070c', paper: '#14171e', gold: '#d3dbe6', text: '#e8ecf3', dot: 'rgba(255,255,255,.09)' },
}

export function render(s = {}, { photo = null, variant = 'marvel' } = {}) {
  const th = THEMES[variant] || THEMES.marvel
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('')
  const hi = (s.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')
  const exp = (s.experience || []).map((j, i) => `
    <article class="panel">
      <span class="num">#${i + 1}</span>
      <h3>${esc(j.role)}</h3>
      <div class="org">${esc(j.company)} <em>${esc(j.dates)}</em></div>
      <p>${esc(j.summary)}</p>
    </article>`).join('')
  const projects = (s.projects || []).map(p => `
    <article class="proj"><h4>${esc(p.name)}</h4><p>${esc(p.blurb)}</p></article>`).join('')
  const skills = (s.skills || []).map(sk => `<span class="chip">${esc(sk)}</span>`).join('')
  const edu = (s.education || []).map(e => `
    <div class="edu"><strong>${esc(e.degree)}</strong><span>${esc(e.school)}${e.year ? ' · ' + esc(e.year) : ''}</span></div>`).join('')

  const burst = (label, inner) => inner ? `
    <section class="sec">
      <h2><span class="burst">${label}</span></h2>
      ${inner}
    </section>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Saira+Condensed:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{--red:${th.accent};--ink:${th.ink};--paper:${th.paper};--gold:${th.gold};--text:${th.text};--line:${th.ink};}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--paper);color:var(--text);font-family:'Saira Condensed',system-ui,sans-serif;font-size:18px;line-height:1.55;overflow-x:hidden;
  background-image:radial-gradient(${th.dot} 1px,transparent 1.4px);background-size:14px 14px;background-attachment:fixed}
.wrap{max-width:960px;margin:0 auto;padding:0 20px 80px}
/* hero */
header{position:relative;margin-top:26px;background:var(--red);border:4px solid var(--line);box-shadow:10px 10px 0 var(--line);
  padding:42px 30px;display:flex;align-items:center;gap:26px;overflow:hidden;flex-wrap:wrap}
header::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.22) 2px,transparent 2.5px);background-size:16px 16px;mix-blend-mode:overlay}
.avatar{width:120px;height:120px;object-fit:cover;border:4px solid var(--ink);box-shadow:6px 6px 0 rgba(0,0,0,.4);position:relative;z-index:1}
.hero-txt{position:relative;z-index:1;color:#fff}
.eyebrow{font-family:'Saira Condensed',sans-serif;font-weight:700;letter-spacing:.3em;text-transform:uppercase;font-size:15px;color:var(--gold)}
h1{font-family:'Anton',sans-serif;font-size:clamp(46px,10vw,96px);line-height:.9;letter-spacing:.01em;text-transform:uppercase;
  color:#fff;-webkit-text-stroke:2px var(--ink);text-shadow:5px 5px 0 var(--ink)}
.headline{font-family:'Anton',sans-serif;font-size:clamp(18px,3.6vw,28px);letter-spacing:.04em;text-transform:uppercase;color:var(--gold);margin-top:6px}
.tagline{font-weight:600;font-size:18px;margin-top:8px;max-width:560px}
/* sections */
.sec{margin-top:48px}
.sec h2{margin-bottom:20px}
.burst{display:inline-block;font-family:'Anton',sans-serif;font-size:32px;letter-spacing:.03em;text-transform:uppercase;color:#fff;background:var(--ink);
  padding:6px 20px;transform:rotate(-2deg);box-shadow:5px 5px 0 var(--red)}
.about{font-size:21px;font-weight:600;border-left:6px solid var(--red);padding-left:18px;max-width:720px}
ul{list-style:none;display:grid;gap:10px}
ul li{position:relative;padding-left:30px;font-weight:600}
ul li::before{content:"★";position:absolute;left:0;color:var(--red)}
/* experience panels */
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.panel{position:relative;background:#fff;border:3px solid var(--line);box-shadow:6px 6px 0 var(--line);padding:18px 18px 16px;color:var(--ink)}
.panel .num{position:absolute;top:-14px;right:12px;font-family:'Anton',sans-serif;font-size:26px;color:var(--red);background:var(--paper);padding:0 6px;border:3px solid var(--line)}
.panel h3{font-family:'Anton',sans-serif;font-size:23px;text-transform:uppercase;line-height:1}
.panel .org{font-weight:700;color:var(--red);margin:4px 0 8px}
.panel .org em{color:var(--ink);font-weight:600;font-style:normal;opacity:.6;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.proj{background:var(--gold);border:3px solid var(--line);box-shadow:5px 5px 0 var(--line);padding:16px;color:var(--ink)}
.proj h4{font-family:'Anton',sans-serif;font-size:20px;text-transform:uppercase;margin-bottom:4px}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chip{font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:15px;background:var(--ink);color:#fff;padding:5px 14px;transform:rotate(-1deg)}
.chip:nth-child(even){background:var(--red);transform:rotate(1deg)}
.edu{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0;border-bottom:2px dashed var(--line);font-weight:600}
.edu span{opacity:.65}
.contact{margin-top:56px;background:var(--ink);color:#fff;border:4px solid var(--line);box-shadow:8px 8px 0 var(--red);padding:30px;text-align:center}
.contact .who{font-family:'Anton',sans-serif;font-size:34px;text-transform:uppercase;color:var(--gold)}
.contact .meta{font-weight:600;margin:6px 0 16px}
.links{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.links a{font-family:'Anton',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:var(--ink);background:var(--gold);text-decoration:none;
  padding:9px 20px;border:3px solid var(--gold);transition:transform .15s}
.links a:hover{transform:translateY(-3px)}
@media(max-width:560px){header{padding:26px 18px}h1{text-shadow:3px 3px 0 var(--ink)}}
</style></head><body>
<div class="wrap">
  <header>
    ${photo ? `<img class="avatar" src="${photo}" alt=""/>` : ''}
    <div class="hero-txt">
      <div class="eyebrow">Featuring</div>
      <h1>${esc(s.name)}</h1>
      <div class="headline">${esc(s.headline)}</div>
      ${s.tagline ? `<p class="tagline">${esc(s.tagline)}</p>` : ''}
    </div>
  </header>
  ${s.about ? burst('Origin Story', `<p class="about">${esc(s.about)}</p>`) : ''}
  ${hi ? burst('Feats', `<ul>${hi}</ul>`) : ''}
  ${exp ? burst('Issues', `<div class="panels">${exp}</div>`) : ''}
  ${projects ? burst('Side Quests', `<div class="grid">${projects}</div>`) : ''}
  ${skills ? burst('Abilities', `<div class="chips">${skills}</div>`) : ''}
  ${edu ? burst('Training', edu) : ''}
  <div class="contact">
    <div class="who">${esc(s.name)}</div>
    <div class="meta">${esc(s.contact?.email || '')}${s.contact?.location ? ' · ' + esc(s.contact.location) : ''}</div>
    ${links ? `<div class="links">${links}</div>` : ''}
  </div>
</div></body></html>`
}
