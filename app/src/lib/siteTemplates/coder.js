// "Coder" — terminal / hacker aesthetic. render(site, opts) → self-contained HTML.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const meta = { id: 'coder', name: 'Coder' }

export function render(s = {}, { photo = null } = {}) {
  const links = (s.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`).join('  ')
  const exp = (s.experience || []).map(j => `
    <div class="row"><span class="g">▸</span> <b>${esc(j.role)}</b> @ ${esc(j.company)} <span class="dim">${esc(j.dates)}</span>
    <div class="sum">${esc(j.summary)}</div></div>`).join('')
  const projects = (s.projects || []).map(p => `<div class="row"><span class="g">★</span> <b>${esc(p.name)}</b> — ${esc(p.blurb)}</div>`).join('')
  const skills = (s.skills || []).map(esc).join('  ·  ')
  const hi = (s.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')
  const edu = (s.education || []).map(e => `<div class="row"><span class="g">▸</span> ${esc(e.degree)} — ${esc(e.school)} <span class="dim">${esc(e.year)}</span></div>`).join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(s.name)}</title><style>
:root{--bg:#0d1117;--fg:#c9d1d9;--g:#3fb950;--dim:#6e7681;}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--fg);font-family:'SF Mono',ui-monospace,Menlo,Consolas,monospace;font-size:15px;line-height:1.7;padding:0}
.win{max-width:820px;margin:0 auto;padding:24px}
.bar{display:flex;gap:8px;align-items:center;padding:10px 14px;background:#161b22;border:1px solid #30363d;border-radius:8px 8px 0 0}
.dot{width:12px;height:12px;border-radius:50%}.r{background:#ff5f56}.y{background:#ffbd2e}.gr{background:#27c93f}
.title{color:var(--dim);margin-left:8px;font-size:13px}
.body{background:#0d1117;border:1px solid #30363d;border-top:none;border-radius:0 0 8px 8px;padding:24px}
.g{color:var(--g)}.dim{color:var(--dim);font-size:13px}
h1{font-size:26px;color:#fff;margin:.2em 0}
.head{display:flex;gap:18px;align-items:center;margin-bottom:8px}
.ava{width:72px;height:72px;border-radius:8px;object-fit:cover;border:1px solid var(--g)}
.prompt{color:var(--g);margin-top:22px;font-weight:700}
.row{margin:8px 0}.sum{color:var(--dim);font-size:13px;margin-left:18px}
ul{margin:6px 0 0 24px}a{color:var(--g);text-decoration:none}a:hover{text-decoration:underline}
.tag{color:var(--fg)}
</style></head><body>
<div class="win">
  <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot gr"></span><span class="title">${esc(s.name)} — ~/portfolio</span></div>
  <div class="body">
    <div class="head">${photo ? `<img class="ava" src="${photo}" alt=""/>` : ''}<div>
      <div class="dim">$ whoami</div><h1>${esc(s.name)}</h1>
      <div class="g">${esc(s.headline)}</div><div class="dim">// ${esc(s.tagline)}</div>
    </div></div>
    <div class="prompt">$ cat about.txt</div><div>${esc(s.about)}</div>
    ${hi ? `<div class="prompt">$ ls highlights/</div><ul>${hi}</ul>` : ''}
    ${exp ? `<div class="prompt">$ git log --experience</div>${exp}` : ''}
    ${projects ? `<div class="prompt">$ ls projects/</div>${projects}` : ''}
    ${skills ? `<div class="prompt">$ echo $SKILLS</div><div class="tag">${skills}</div>` : ''}
    ${edu ? `<div class="prompt">$ cat education.txt</div>${edu}` : ''}
    <div class="prompt">$ contact --me</div>
    <div>${esc(s.contact?.email || '')}  ${esc(s.contact?.location || '')}</div>
    ${links ? `<div style="margin-top:6px">${links}</div>` : ''}
  </div>
</div></body></html>`
}
