// "PM" — elegant, career-journey timeline. render(site, opts) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'pm', name: 'PM' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('')
  const timeline = (s.experience || []).map(j => `
    <div class="t-item">
      <div class="t-dot"></div>
      <div class="t-head"><b>${esc(j.role)}</b> · ${esc(j.company)} <span class="dates">${esc(j.dates)}</span></div>
      <p>${esc(j.summary)}</p>
    </div>`).join('')
  const hi = (s.highlights || []).map(h => `<div class="hi">${esc(h)}</div>`).join('')
  const skills = (s.skills || []).map(k => `<span class="chip">${esc(k)}</span>`).join('')
  const projects = (s.projects || []).map(p => `<div class="proj"><b>${esc(p.name)}</b><p>${esc(p.blurb)}</p></div>`).join('')
  const edu = (s.education || []).map(e => `<div>${esc(e.degree)} — ${esc(e.school)} <span class="dates">${esc(e.year)}</span></div>`).join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"/>
<style>
:root{--ink:#1c2433;--muted:#6b7280;--accent:#3b6ea5;--line:#e6e8ec;--bg:#fbfcfe;}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--ink);font-family:'Inter',system-ui,sans-serif;line-height:1.6}
.wrap{max-width:760px;margin:0 auto;padding:56px 28px}
.hero{display:flex;gap:22px;align-items:center;margin-bottom:8px}
.ava{width:92px;height:92px;border-radius:50%;object-fit:cover;border:3px solid #fff;box-shadow:0 4px 18px rgba(0,0,0,.12)}
h1{font-family:'Fraunces',serif;font-size:38px;line-height:1.05}
.headline{color:var(--accent);font-weight:600;margin-top:4px}
.tagline{color:var(--muted)}
.about{font-size:17px;margin:24px 0 8px}
h2{font-family:'Fraunces',serif;font-size:22px;margin:34px 0 14px}
.hi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.hi{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 14px;font-weight:500}
.timeline{border-left:2px solid var(--line);margin-left:6px;padding-left:22px}
.t-item{position:relative;margin-bottom:22px}
.t-dot{position:absolute;left:-29px;top:6px;width:11px;height:11px;border-radius:50%;background:var(--accent);border:2px solid #fff}
.dates{color:var(--muted);font-size:13px;font-weight:400}
.t-head{font-size:16px}.t-item p{color:var(--muted);margin-top:2px}
.chip{display:inline-block;background:#fff;border:1px solid var(--line);border-radius:20px;padding:5px 12px;margin:0 6px 6px 0;font-size:13px}
.proj{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:10px}.proj p{color:var(--muted)}
.contact{margin-top:34px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted)}
a{color:var(--accent);text-decoration:none;margin-right:14px}a:hover{text-decoration:underline}
</style></head><body>
<div class="wrap">
  <div class="hero">${photo ? `<img class="ava" src="${photo}" alt=""/>` : ''}<div>
    <h1>${esc(s.name)}</h1><div class="headline">${esc(s.headline)}</div><div class="tagline">${esc(s.tagline)}</div>
  </div></div>
  <p class="about">${esc(s.about)}</p>
  ${hi ? `<h2>Highlights</h2><div class="hi-grid">${hi}</div>` : ''}
  ${timeline ? `<h2>Career Journey</h2><div class="timeline">${timeline}</div>` : ''}
  ${projects ? `<h2>Selected Work</h2>${projects}` : ''}
  ${skills ? `<h2>Skills</h2><div>${skills}</div>` : ''}
  ${edu ? `<h2>Education</h2>${edu}` : ''}
  <div class="contact">${esc(s.contact?.email || '')} · ${esc(s.contact?.location || '')}<div style="margin-top:8px">${links}</div></div>
</div></body></html>`
}
