// "Executive" — senior-leadership: minimal navy/charcoal + gold, big type,
// impact-metric band, one pull-quote. render(site, opts) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'executive', name: 'Executive' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('')
  const metrics = (s.highlights || []).slice(0, 4).map(h => `<div class="metric">${esc(h)}</div>`).join('')
  const exp = (s.experience || []).map(j => `
    <div class="role"><div class="role-h"><span><b>${esc(j.role)}</b> · ${esc(j.company)}</span><span class="dates">${esc(j.dates)}</span></div>
    <p>${esc(j.summary)}</p></div>`).join('')
  const projects = (s.projects || []).map(p => `<div class="role"><b>${esc(p.name)}</b><p>${esc(p.blurb)}</p></div>`).join('')
  const skills = (s.skills || []).map(k => `<span class="chip">${esc(k)}</span>`).join('')
  const edu = (s.education || []).map(e => `<div>${esc(e.degree)} — ${esc(e.school)} <span class="dates">${esc(e.year)}</span></div>`).join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@300;400;500&display=swap" rel="stylesheet"/>
<style>
:root{--navy:#0f1e3c;--ink:#16203a;--muted:#7b8499;--gold:#c8a96e;--bg:#fff;--line:#e7eaf0;}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Inter',system-ui,sans-serif;color:var(--ink);background:var(--bg);line-height:1.6}
.hero{background:var(--navy);color:#fff;padding:70px 28px 56px}
.hero-in{max-width:860px;margin:0 auto;display:flex;gap:28px;align-items:center}
.ava{width:120px;height:120px;border-radius:50%;object-fit:cover;border:2px solid var(--gold)}
h1{font-family:'Cormorant Garamond',serif;font-size:52px;line-height:1;letter-spacing:.01em}
.headline{color:var(--gold);font-size:18px;font-weight:500;margin-top:10px;letter-spacing:.02em}
.tagline{color:rgba(255,255,255,.7);margin-top:6px;font-weight:300}
.band{background:#0b1730;color:#fff;padding:22px 28px}
.band-in{max-width:860px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:18px}
.metric{border-left:2px solid var(--gold);padding-left:14px;font-size:14px;color:rgba(255,255,255,.85)}
.wrap{max-width:860px;margin:0 auto;padding:48px 28px}
h2{font-family:'Cormorant Garamond',serif;font-size:26px;color:var(--navy);margin:30px 0 14px;border-bottom:1px solid var(--line);padding-bottom:6px}
.quote{font-family:'Cormorant Garamond',serif;font-size:24px;color:var(--navy);font-style:italic;text-align:center;margin:18px 0}
.role{margin-bottom:18px}.role-h{display:flex;justify-content:space-between;align-items:baseline}
.dates{color:var(--muted);font-size:13px}.role p{color:var(--muted)}
.chip{display:inline-block;border:1px solid var(--line);border-radius:4px;padding:5px 11px;margin:0 6px 6px 0;font-size:13px;color:var(--navy)}
.contact{margin-top:30px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted)}
a{color:var(--navy);text-decoration:none;margin-right:14px;border-bottom:1px solid var(--gold)}
</style></head><body>
<div class="hero"><div class="hero-in">${photo ? `<img class="ava" src="${photo}" alt=""/>` : ''}<div>
  <h1>${esc(s.name)}</h1><div class="headline">${esc(s.headline)}</div><div class="tagline">${esc(s.tagline)}</div>
</div></div></div>
${metrics ? `<div class="band"><div class="band-in">${metrics}</div></div>` : ''}
<div class="wrap">
  ${s.about ? `<div class="quote">“${esc(s.about)}”</div>` : ''}
  ${exp ? `<h2>Leadership Experience</h2>${exp}` : ''}
  ${projects ? `<h2>Signature Initiatives</h2>${projects}` : ''}
  ${skills ? `<h2>Areas of Expertise</h2><div>${skills}</div>` : ''}
  ${edu ? `<h2>Education</h2>${edu}` : ''}
  <div class="contact">${esc(s.contact?.email || '')} · ${esc(s.contact?.location || '')}<div style="margin-top:8px">${links}</div></div>
</div></body></html>`
}
