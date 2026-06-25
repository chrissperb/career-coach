// "First-timer" — a full Stanford-inspired institutional/editorial site (drawn
// from stanford.edu): Cardinal #8C1515, Source Serif display + Source Sans body,
// a sandstone hero band, featured highlight cards, generous academic whitespace,
// and a cardinal footer. render(site, opts) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'firstTimer', name: 'First-timer' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('<span class="dot">·</span>')
  const hi = (s.highlights || []).slice(0, 6).map(h => `<div class="card"><span class="card-rule"></span><p>${esc(h)}</p></div>`).join('')
  const exp = (s.experience || []).map(j => `
    <div class="entry">
      <div class="entry-h"><span class="role">${esc(j.role)}<span class="org"> · ${esc(j.company)}</span></span><span class="yr">${esc(j.dates)}</span></div>
      <p>${esc(j.summary)}</p>
    </div>`).join('')
  const edu = (s.education || []).map(e => `
    <div class="entry"><div class="entry-h"><span class="role">${esc(e.school)}</span><span class="yr">${esc(e.year)}</span></div><p>${esc(e.degree)}</p></div>`).join('')
  const projects = (s.projects || []).map(p => `<div class="entry"><span class="role">${esc(p.name)}</span><p>${esc(p.blurb)}</p></div>`).join('')
  const skills = (s.skills || []).map(sk => `<span class="tag">${esc(sk)}</span>`).join('')
  const section = (label, inner, cls = '') => inner ? `<section class="${cls}"><h2>${label}</h2>${inner}</section>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet"/>
<style>
:root{--cardinal:#8C1515;--cardinal-dk:#820000;--ink:#2e2d29;--grey:#53565a;--muted:#766f66;--fog:#f4f3ef;--sand:#f7f3ea;--bg:#ffffff;--line:#e4e0d6;}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--ink);font-family:'Source Sans 3',system-ui,sans-serif;font-size:17px;line-height:1.7}
.topbar{height:6px;background:var(--cardinal)}
/* masthead */
.mast{max-width:1000px;margin:0 auto;padding:18px 32px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:1px solid var(--line)}
.mast .nm{font-family:'Source Serif 4',serif;font-weight:700;font-size:19px;color:var(--cardinal);letter-spacing:-.01em}
.mast .nav{color:var(--grey);font-size:14px}
.mast .nav a{color:var(--cardinal);text-decoration:none}.mast .nav a:hover{text-decoration:underline}
.mast .dot{margin:0 .45em;color:var(--line)}
/* hero band */
.hero{background:var(--sand);border-bottom:1px solid var(--line)}
.hero-in{max-width:1000px;margin:0 auto;padding:64px 32px;display:flex;gap:38px;align-items:center;flex-wrap:wrap}
.hero .accent{width:5px;align-self:stretch;background:var(--cardinal);border-radius:2px;min-height:120px}
.hero .txt{flex:1;min-width:280px}
.ava{width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid var(--cardinal);flex-shrink:0}
.eyebrow{font-weight:700;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--cardinal)}
h1{font-family:'Source Serif 4',Georgia,serif;font-weight:700;font-size:clamp(42px,6.5vw,62px);line-height:1.03;letter-spacing:-.015em;color:var(--ink);margin:6px 0 0}
.headline{font-family:'Source Serif 4',serif;font-size:clamp(19px,2.6vw,24px);color:var(--cardinal);margin-top:10px;font-weight:400}
.tagline{color:var(--grey);font-size:17px;margin-top:12px;max-width:620px}
.contact{color:var(--grey);font-size:14.5px;margin-top:16px}
.contact a{color:var(--cardinal);text-decoration:none}.contact a:hover{text-decoration:underline}
.contact .dot{margin:0 .5em;color:var(--line)}
/* content */
.wrap{max-width:1000px;margin:0 auto;padding:8px 32px 20px}
section{margin-top:52px}
h2{font-family:'Source Serif 4',serif;font-weight:600;font-size:14px;letter-spacing:.16em;text-transform:uppercase;color:var(--cardinal);padding-bottom:8px;margin-bottom:22px;border-bottom:2px solid var(--cardinal);display:inline-block;min-width:min(280px,52%)}
.lead{font-family:'Source Serif 4',serif;font-size:22px;line-height:1.6;color:#3a3833;max-width:760px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}
.card{background:var(--fog);border:1px solid var(--line);border-radius:8px;padding:20px 20px 22px;position:relative;overflow:hidden}
.card-rule{position:absolute;top:0;left:0;right:0;height:4px;background:var(--cardinal)}
.card p{color:#3a3833;font-size:16px;line-height:1.55;margin-top:6px}
.entry{margin-bottom:22px;max-width:820px}
.entry-h{display:flex;justify-content:space-between;align-items:baseline;gap:14px;flex-wrap:wrap}
.role{font-weight:600;font-size:17.5px;color:var(--ink)}.org{font-weight:400;color:var(--grey)}
.yr{color:var(--grey);font-size:14.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.entry p{color:var(--muted);margin-top:3px}
.tags{display:flex;flex-wrap:wrap;gap:9px}
.tag{font-size:14px;color:var(--cardinal-dk);background:var(--fog);border:1px solid var(--line);border-radius:4px;padding:5px 12px}
a{color:var(--cardinal)}
/* footer */
.foot{margin-top:64px;background:var(--cardinal);color:#fff;padding:30px 32px;text-align:center}
.foot .who{font-family:'Source Serif 4',serif;font-weight:700;font-size:22px}
.foot .meta{color:rgba(255,255,255,.85);font-size:14.5px;margin-top:5px}
.foot a{color:#fff}
@media(max-width:560px){.entry-h{gap:2px}.hero .accent{display:none}}
</style></head><body>
<div class="topbar"></div>
<div class="mast">
  <div class="nm">${esc(s.name)}</div>
  <div class="nav">${[esc(s.contact?.email || ''), esc(s.contact?.location || '')].filter(Boolean).join('<span class="dot">·</span>')}</div>
</div>
<header class="hero"><div class="hero-in">
  <div class="accent"></div>
  ${photo ? `<img class="ava" src="${photo}" alt=""/>` : ''}
  <div class="txt">
    <div class="eyebrow">Curriculum Vitae</div>
    <h1>${esc(s.name)}</h1>
    ${s.headline ? `<div class="headline">${esc(s.headline)}</div>` : ''}
    ${s.tagline ? `<div class="tagline">${esc(s.tagline)}</div>` : ''}
    ${links ? `<div class="contact">${links}</div>` : ''}
  </div>
</div></header>
<div class="wrap">
  ${s.about ? `<section><p class="lead">${esc(s.about)}</p></section>` : ''}
  ${section('Honors &amp; Highlights', hi ? `<div class="cards">${hi}</div>` : '')}
  ${section('Experience', exp)}
  ${section('Education', edu)}
  ${section('Projects', projects)}
  ${section('Skills', skills ? `<div class="tags">${skills}</div>` : '')}
</div>
<div class="foot">
  <div class="who">${esc(s.name)}</div>
  <div class="meta">${[esc(s.contact?.email || ''), esc(s.contact?.location || '')].filter(Boolean).join(' · ')}</div>
</div>
</body></html>`
}
