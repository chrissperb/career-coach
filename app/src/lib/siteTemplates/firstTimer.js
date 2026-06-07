// "First-timer" — Ivy / Princeton academic style. render(site, opts) → HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'firstTimer', name: 'First-timer' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join(' · ')
  const exp = (s.experience || []).map(j => `
    <div class="entry"><div class="entry-h"><span><b>${esc(j.role)}</b>, ${esc(j.company)}</span><span class="yr">${esc(j.dates)}</span></div>
    <p>${esc(j.summary)}</p></div>`).join('')
  const edu = (s.education || []).map(e => `<div class="entry"><div class="entry-h"><span><b>${esc(e.school)}</b></span><span class="yr">${esc(e.year)}</span></div><p>${esc(e.degree)}</p></div>`).join('')
  const hi = (s.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')
  const projects = (s.projects || []).map(p => `<div class="entry"><b>${esc(p.name)}</b><p>${esc(p.blurb)}</p></div>`).join('')
  const skills = (s.skills || []).map(esc).join(' · ')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=EB+Garamond:wght@400;500&display=swap" rel="stylesheet"/>
<style>
:root{--crimson:#7b1113;--ink:#241f1c;--muted:#6b625c;--cream:#fbf8f1;--line:#e3dccd;}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:'EB Garamond',Georgia,serif;font-size:18px;line-height:1.65}
.wrap{max-width:720px;margin:0 auto;padding:60px 32px}
.head{text-align:center;border-bottom:3px double var(--crimson);padding-bottom:22px;margin-bottom:8px}
.ava{width:104px;height:104px;border-radius:50%;object-fit:cover;border:2px solid var(--crimson);margin-bottom:14px}
h1{font-family:'Playfair Display',serif;font-size:40px;color:var(--crimson);letter-spacing:.01em}
.headline{font-style:italic;font-size:19px;margin-top:4px}
.tagline{color:var(--muted);margin-top:4px}
.contact{color:var(--muted);font-size:15px;margin-top:10px}
h2{font-family:'Playfair Display',serif;font-size:15px;letter-spacing:.18em;text-transform:uppercase;color:var(--crimson);text-align:center;margin:34px 0 14px}
.about{text-align:center;max-width:600px;margin:24px auto 0}
.entry{margin-bottom:16px}.entry-h{display:flex;justify-content:space-between;align-items:baseline}
.yr{color:var(--muted);font-size:15px;font-style:italic}.entry p{color:var(--muted)}
ul{margin:0 auto;max-width:600px;padding-left:22px}
.skills{text-align:center;color:var(--ink)}
a{color:var(--crimson)}
</style></head><body>
<div class="wrap">
  <div class="head">
    ${photo ? `<img class="ava" src="${photo}" alt=""/>` : ''}
    <h1>${esc(s.name)}</h1>
    <div class="headline">${esc(s.headline)}</div>
    <div class="tagline">${esc(s.tagline)}</div>
    <div class="contact">${esc(s.contact?.email || '')} · ${esc(s.contact?.location || '')}${links ? ' · ' + links : ''}</div>
  </div>
  ${s.about ? `<p class="about">${esc(s.about)}</p>` : ''}
  ${hi ? `<h2>Honors &amp; Highlights</h2><ul>${hi}</ul>` : ''}
  ${exp ? `<h2>Experience</h2>${exp}` : ''}
  ${edu ? `<h2>Education</h2>${edu}` : ''}
  ${projects ? `<h2>Projects</h2>${projects}` : ''}
  ${skills ? `<h2>Skills</h2><div class="skills">${skills}</div>` : ''}
</div></body></html>`
}
