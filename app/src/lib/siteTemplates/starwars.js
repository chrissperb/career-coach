// "Star Wars" — galactic sci-fi. Deep space + starfield, opening-crawl gold,
// holographic cyan, lightsaber section dividers. render(site, opts) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'starwars', name: 'Galactic' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('')
  const hi = (s.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')
  const exp = (s.experience || []).map(j => `
    <article class="entry">
      <div class="entry-head"><h3>${esc(j.role)}</h3><span class="when">${esc(j.dates)}</span></div>
      <div class="org">${esc(j.company)}</div>
      <p>${esc(j.summary)}</p>
    </article>`).join('')
  const projects = (s.projects || []).map(p => `
    <article class="proj"><h4>${esc(p.name)}</h4><p>${esc(p.blurb)}</p></article>`).join('')
  const skills = (s.skills || []).map(sk => `<span class="chip">${esc(sk)}</span>`).join('')
  const edu = (s.education || []).map(e => `
    <div class="edu"><strong>${esc(e.degree)}</strong><span>${esc(e.school)}${e.year ? ' · ' + esc(e.year) : ''}</span></div>`).join('')

  const section = (label, inner) => inner ? `
    <section class="sec">
      <div class="saber"><span class="hilt"></span><span class="blade"></span></div>
      <h2>${label}</h2>
      ${inner}
    </section>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Pathway+Gothic+One&family=Titillium+Web:wght@300;400;600;700&display=swap" rel="stylesheet">
<style>
:root{--gold:#ffe81f;--cyan:#5fe3ff;--ink:#03060f;--panel:#0a1020;--fg:#cdd6e6;--muted:#7c8aa6;}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--ink);color:var(--fg);font-family:'Titillium Web',system-ui,sans-serif;font-weight:300;line-height:1.7;overflow-x:hidden}
/* starfield */
body::before,body::after{content:"";position:fixed;inset:0;z-index:0;pointer-events:none}
body::before{background:
  radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 60%,#fff,transparent),
  radial-gradient(1px 1px at 40% 80%,#cfe,transparent),radial-gradient(2px 2px at 85% 20%,#fff,transparent),
  radial-gradient(1px 1px at 55% 15%,#fff,transparent),radial-gradient(1px 1px at 12% 70%,#bdf,transparent),
  radial-gradient(1px 1px at 90% 85%,#fff,transparent);background-repeat:no-repeat;opacity:.65}
body::after{background:radial-gradient(900px 600px at 75% -10%,rgba(95,227,255,.10),transparent 60%),radial-gradient(700px 500px at 10% 110%,rgba(255,232,31,.07),transparent 60%)}
.wrap{position:relative;z-index:1;max-width:880px;margin:0 auto;padding:0 24px 90px}
/* hero */
header{min-height:86vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:18px;padding:80px 0 40px}
.avatar{width:104px;height:104px;border-radius:50%;object-fit:cover;border:2px solid var(--cyan);box-shadow:0 0 28px rgba(95,227,255,.45)}
.eyebrow{font-family:'Pathway Gothic One',sans-serif;letter-spacing:.5em;text-transform:uppercase;color:var(--cyan);font-size:14px;padding-left:.5em}
h1{font-family:'Pathway Gothic One',sans-serif;font-size:clamp(48px,11vw,104px);line-height:.92;letter-spacing:.02em;text-transform:uppercase;
   color:var(--gold);text-shadow:0 0 30px rgba(255,232,31,.35)}
.headline{font-family:'Pathway Gothic One',sans-serif;font-size:clamp(18px,3.4vw,26px);letter-spacing:.32em;text-transform:uppercase;color:#fff}
.tagline{max-width:560px;color:var(--muted);font-style:italic;font-size:17px}
/* sections */
.sec{margin-top:56px;animation:rise .7s ease both}
.sec h2{font-family:'Pathway Gothic One',sans-serif;font-size:30px;letter-spacing:.28em;text-transform:uppercase;color:#fff;margin-bottom:18px}
.saber{display:flex;align-items:center;gap:0;margin-bottom:10px}
.saber .hilt{width:26px;height:8px;border-radius:2px;background:linear-gradient(#9aa6bb,#56607a)}
.saber .blade{height:3px;flex:0 0 180px;border-radius:3px;background:linear-gradient(90deg,var(--cyan),rgba(95,227,255,0));box-shadow:0 0 12px var(--cyan)}
.about{font-size:19px;font-weight:400;color:#e7edf7;max-width:680px}
ul{list-style:none;display:grid;gap:10px}
ul li{position:relative;padding-left:26px;color:#e7edf7}
ul li::before{content:"▸";position:absolute;left:0;color:var(--gold)}
.entry{border-left:2px solid rgba(95,227,255,.25);padding:4px 0 18px 20px;margin-bottom:6px}
.entry-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.entry h3{font-family:'Pathway Gothic One',sans-serif;font-size:24px;letter-spacing:.04em;color:#fff;text-transform:uppercase}
.entry .org{color:var(--gold);font-weight:600;margin:.1em 0 .4em}
.entry .when{color:var(--muted);font-size:14px;white-space:nowrap}
.entry p{color:var(--fg)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.proj{background:var(--panel);border:1px solid rgba(95,227,255,.18);border-radius:12px;padding:18px;transition:transform .2s,border-color .2s}
.proj:hover{transform:translateY(-4px);border-color:var(--cyan)}
.proj h4{font-family:'Pathway Gothic One',sans-serif;font-size:20px;letter-spacing:.06em;text-transform:uppercase;color:var(--cyan);margin-bottom:6px}
.chips{display:flex;flex-wrap:wrap;gap:9px}
.chip{font-family:'Pathway Gothic One',sans-serif;letter-spacing:.12em;text-transform:uppercase;font-size:14px;color:var(--gold);
  border:1px solid rgba(255,232,31,.35);border-radius:999px;padding:5px 14px}
.edu{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.edu span{color:var(--muted)}
.contact{margin-top:60px;text-align:center;border-top:1px solid rgba(95,227,255,.2);padding-top:30px}
.contact .who{font-family:'Pathway Gothic One',sans-serif;font-size:26px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.contact .meta{color:var(--muted);margin:6px 0 14px}
.links{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.links a{font-family:'Pathway Gothic One',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--cyan);text-decoration:none;
  border:1px solid var(--cyan);border-radius:8px;padding:8px 18px;transition:background .2s,color .2s}
.links a:hover{background:var(--cyan);color:var(--ink)}
@keyframes rise{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
@media(max-width:600px){.entry-head{gap:2px}}
</style></head><body>
<div class="wrap">
  <header>
    ${photo ? `<img class="avatar" src="${photo}" alt=""/>` : ''}
    <div class="eyebrow">A long career, in a galaxy near you</div>
    <h1>${esc(s.name)}</h1>
    <div class="headline">${esc(s.headline)}</div>
    ${s.tagline ? `<p class="tagline">"${esc(s.tagline)}"</p>` : ''}
  </header>
  ${s.about ? section('Origin', `<p class="about">${esc(s.about)}</p>`) : ''}
  ${hi ? section('Mission Log', `<ul>${hi}</ul>`) : ''}
  ${exp ? section('Campaigns', exp) : ''}
  ${projects ? section('Artifacts', `<div class="grid">${projects}</div>`) : ''}
  ${skills ? section('Powers', `<div class="chips">${skills}</div>`) : ''}
  ${edu ? section('Training', edu) : ''}
  <div class="contact">
    <div class="who">${esc(s.name)}</div>
    <div class="meta">${esc(s.contact?.email || '')}${s.contact?.location ? ' · ' + esc(s.contact.location) : ''}</div>
    ${links ? `<div class="links">${links}</div>` : ''}
  </div>
</div></body></html>`
}
