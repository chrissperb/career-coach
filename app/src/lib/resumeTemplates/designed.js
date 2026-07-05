// Designed résumé (navy 2-column), ported from fefoabreu.me/resume-sr-tech-pm.html.
// render(resume, { palette, photo }) → full printable HTML string (selectable text).
import { getLang } from '../../i18n.jsx'

// Section headings follow the app language so a PT-BR résumé is PT end-to-end.
const LABELS = {
  en: { summary: 'Professional Summary', experience: 'Experience', education: 'Education', skills: 'Skills', achievements: 'Key Achievements', certifications: 'Certifications' },
  pt: { summary: 'Resumo Profissional', experience: 'Experiência', education: 'Formação', skills: 'Habilidades', achievements: 'Principais Conquistas', certifications: 'Certificações' },
}

const PALETTES = {
  blue:   { name: 'Something Blue',       swatch: '#0f1e3c', navy: '#0f1e3c', accent: '#1e6fd9', sidebar: '#eef4fd', text: '#1c2030', muted: '#6b7280', tagBg: 'rgba(30,111,217,.08)', tagBorder: 'rgba(30,111,217,.22)', star: '#c8a96e' },
  green:  { name: 'Geniuses Pick Green', swatch: '#2f4a39', navy: '#22382b', accent: '#3a5a46', sidebar: '#eaf1ec', text: '#1a2922', muted: '#566b5f', tagBg: 'rgba(34,56,43,.09)', tagBorder: 'rgba(34,56,43,.28)', star: '#b08d57' },
  pastel: { name: 'Career Coach Pastel', swatch: '#92400e', navy: '#92400e', accent: '#92400e', sidebar: '#e2d9cc', text: '#2c1f14', muted: '#8c7556', tagBg: 'rgba(146,64,14,.10)', tagBorder: 'rgba(146,64,14,.28)', star: '#c8a96e' },
  teal:   { name: 'Keep it teal',        swatch: '#115e59', navy: '#115e59', accent: '#0d9488', sidebar: '#e7f4f2', text: '#132e2b', muted: '#557370', tagBg: 'rgba(13,148,136,.09)', tagBorder: 'rgba(13,148,136,.26)', star: '#c8a96e' },
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export const PALETTE_OPTIONS = Object.entries(PALETTES).map(([id, p]) => ({ id, name: p.name, swatch: p.swatch }))

export function render(r = {}, { palette = 'blue', photo = null } = {}) {
  const p = PALETTES[palette] || PALETTES.blue
  const L = LABELS[getLang()] || LABELS.en
  const contact = [r.location, r.email, r.phone, ...(r.links || []).map(l => l.url || l.label)].filter(Boolean)

  const experience = (r.experience || []).map(j => `
    <div class="job">
      <div class="job-header">
        <div class="job-company">${esc(j.company)}</div>
        <div class="job-dates">${esc(j.dates)}</div>
      </div>
      <div class="job-meta"><strong>${esc(j.role)}</strong>${j.location ? ' · ' + esc(j.location) : ''}</div>
      <ul class="job-bullets">${(j.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>`).join('')

  const education = (r.education || []).map(e => `
    <div class="edu-item">
      <div class="edu-degree">${esc(e.degree)}</div>
      <div class="edu-school">${esc(e.school)}${e.year ? ' · ' + esc(e.year) : ''}</div>
    </div>`).join('')

  const skills = (r.skills || []).map(s => `<span class="tag">${esc(s)}</span>`).join('')
  const achievements = (r.achievements || []).map(a => `
    <div class="achievement"><span class="achievement-star">★</span><p>${esc(a)}</p></div>`).join('')
  const certs = (r.certifications || []).map(c => `<div class="cert-item"><div class="cert-name">${esc(c)}</div></div>`).join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" />
<title>${esc(r.name || 'Résumé')}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
<style>
:root{--navy:${p.navy};--accent:${p.accent};--sidebar:${p.sidebar};--text:${p.text};--muted:${p.muted};--star:${p.star};}
@page{size:letter;margin:0;}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'DM Sans',system-ui,sans-serif;color:var(--text);font-size:9.5pt;line-height:1.5;background:#fff;orphans:2;widows:2;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.header{background:var(--navy);color:#fff;padding:.32in .42in;display:flex;align-items:center;justify-content:space-between;gap:1rem;}
.header-name{font-size:23pt;font-weight:700;letter-spacing:-.02em;line-height:1.05;}
.header-title{font-size:10pt;font-weight:300;color:rgba(255,255,255,.82);margin-top:.18rem;}
.header-contact{display:flex;flex-wrap:wrap;gap:.2rem .9rem;margin-top:.4rem;font-size:8pt;color:rgba(255,255,255,.7);}
.header-photo{width:88px;height:88px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.35);flex-shrink:0;}
/* The sidebar tint is painted as a full-height gradient stripe on the grid
   container (not the right cell), so on a 2-page résumé it renders as a clean,
   consistent sidebar on EVERY page instead of an empty stranded cell. The stop
   at 64.9% matches the 1.85fr/1fr column split. */
.body{display:grid;grid-template-columns:1.85fr 1fr;background:linear-gradient(to right,#fff 0 64.9%,var(--sidebar) 64.9% 100%);-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.col-left{padding:.24in .26in .24in .42in;}
.col-right{padding:.24in .26in;}
.section-label{font-size:7pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);border-bottom:1.5px solid var(--accent);padding-bottom:.16rem;margin-bottom:.32rem;margin-top:.02in;break-after:avoid;page-break-after:avoid;}
.col-left .section-label:first-child,.col-right .section-label:first-child{margin-top:0;}
.summary p{font-size:9pt;line-height:1.55;margin-bottom:.14in;}
.job{margin-bottom:.16in;break-inside:avoid;}
.job-header{display:flex;justify-content:space-between;align-items:baseline;}
.job-company{font-size:11pt;font-weight:700;color:var(--navy);}
.job-dates{font-size:8pt;color:var(--muted);white-space:nowrap;}
.job-meta{font-size:8.5pt;color:var(--muted);margin:.04rem 0 .12rem;}
.job-meta strong{font-weight:600;color:var(--text);}
.job-bullets{padding-left:.16in;margin:0;}
.job-bullets li{font-size:9pt;line-height:1.5;margin-bottom:.04in;}
.edu-item{margin-bottom:.08in;break-inside:avoid;}
.achievement,.cert-item{break-inside:avoid;}
.edu-degree{font-size:9pt;font-weight:600;}
.edu-school{font-size:8pt;color:var(--muted);}
.sidebar-section{margin-bottom:.18in;}
.tags{display:flex;flex-wrap:wrap;gap:.18rem;}
.tag{font-size:7.5pt;padding:.1rem .4rem;background:${p.tagBg};border:1px solid ${p.tagBorder};border-radius:10px;color:var(--navy);}
.achievement{display:flex;align-items:flex-start;gap:.32rem;margin-bottom:.1rem;}
.achievement-star{color:var(--star);font-size:9pt;flex-shrink:0;}
.achievement p{font-size:8pt;line-height:1.45;}
.cert-item{margin-bottom:.06rem;}
.cert-name{font-size:8.5pt;font-weight:600;}
@media print{a{color:inherit!important;text-decoration:none!important;}}
</style></head><body>
<header class="header">
  <div class="header-text">
    <div class="header-name">${esc(r.name || '')}</div>
    <div class="header-title">${esc(r.title || '')}</div>
    <div class="header-contact">${contact.map(c => `<span>${esc(c)}</span>`).join('')}</div>
  </div>
  ${photo ? `<img class="header-photo" src="${photo}" alt="" />` : ''}
</header>
<div class="body">
  <div class="col-left">
    ${r.summary ? `<div class="summary"><div class="section-label">${L.summary}</div><p>${esc(r.summary)}</p></div>` : ''}
    ${experience ? `<div class="section-label">${L.experience}</div>${experience}` : ''}
    ${education ? `<div class="section-label" style="margin-top:.16in">${L.education}</div>${education}` : ''}
  </div>
  <div class="col-right">
    ${skills ? `<div class="sidebar-section"><div class="section-label">${L.skills}</div><div class="tags">${skills}</div></div>` : ''}
    ${achievements ? `<div class="sidebar-section"><div class="section-label">${L.achievements}</div>${achievements}</div>` : ''}
    ${certs ? `<div class="sidebar-section"><div class="section-label">${L.certifications}</div>${certs}</div>` : ''}
  </div>
</div>
</body></html>`
}
