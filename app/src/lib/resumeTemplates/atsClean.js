// Clean single-column ATS résumé, ported from fefoabreu.me/resume-ats.html.
// Arial, hr dividers, no photo/columns — parses cleanly in real ATS systems.
// render(resume) → full printable HTML string. Flows naturally across pages.
import { getLang } from '../../i18n.jsx'

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

// Section headings follow the app language so a PT-BR résumé is PT end-to-end.
const LABELS = {
  en: { summary: 'Professional Summary', experience: 'Experience', education: 'Education', skills: 'Key Skills', certifications: 'Certifications' },
  pt: { summary: 'Resumo Profissional', experience: 'Experiência', education: 'Formação', skills: 'Principais Habilidades', certifications: 'Certificações' },
}

export function render(r = {}) {
  const L = LABELS[getLang()] || LABELS.en
  const contact = [r.location, r.email, r.phone, ...(r.links || []).map(l => l.url || l.label)].filter(Boolean)

  // Tolerate both the new (template) shape and the legacy one.
  const flatSkills = (r.skillGroups || []).length
    ? (r.skillGroups || []).flatMap(g => g.items || [])
    : (r.skills || [])
  const certName = c => typeof c === 'string' ? c : c?.name
  const skills = flatSkills.length
    ? `<div class="section-header">${L.skills}</div><p class="skills">${flatSkills.map(esc).join(' · ')}</p>` : ''

  // Key Professional Skills / Key Activities render as bold-lead lines when present.
  const leadSection = (title, arr) => (arr || []).length
    ? `<div class="section-header">${esc(title)}</div>${(arr || []).map(k =>
        `<p class="summary" style="margin-bottom:.06in">${k.label ? `<strong>${esc(k.label)}:</strong> ` : ''}${esc(k.text || '')}</p>`).join('')}` : ''
  const keyProf = leadSection('Key Professional Skills', r.keyProfessionalSkills)
  const keyAct = leadSection('Key Activities & Programs', r.keyActivities)

  const experience = (r.experience || []).map(j => `
    <div class="job">
      <div class="job-header">
        <span class="job-company">${esc(j.company)}${j.years ? ' · ' + esc(j.years) : ''}</span>
        <span class="job-dates">${esc(j.dates)}</span>
      </div>
      <div class="job-meta">${esc(j.role)}${j.dept ? ' — ' + esc(j.dept) : ''}${j.location ? ' — ' + esc(j.location) : ''}</div>
      ${j.narrative
        ? `<p class="summary">${esc(j.narrative)}</p>`
        : `<ul class="job-bullets">${(j.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>`}
    </div>`).join('')

  const education = (r.education || []).map(e =>
    `<div class="edu">${esc(e.degree)}${e.school ? ' — ' + esc(e.school) : ''}${e.honors ? ', ' + esc(e.honors) : ''}${e.year ? ' (' + esc(e.year) + ')' : ''}</div>`).join('')

  const achievements = (r.achievements || []).length
    ? `<div class="section-header">Selected Achievements</div><ul class="job-bullets">${(r.achievements || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''

  const certs = (r.certifications || []).length
    ? `<div class="section-header">${L.certifications}</div><p>${(r.certifications || []).map(c => esc(certName(c))).filter(Boolean).join(' · ')}</p>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" />
<title>${esc(r.name || 'Résumé')}</title>
<style>
@page{size:letter;margin:.42in .6in;}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{font-family:Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.45;color:#111;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.header-name{font-size:19pt;font-weight:700;letter-spacing:-.01em;margin-bottom:.04in;}
.header-title{font-size:11pt;margin-bottom:.05in;}
.header-contact{font-size:9pt;color:#333;}
.header-contact span{margin-right:1.2em;white-space:nowrap;}
hr{border:none;border-top:1.5px solid #111;margin:.1in 0 .08in;}
.section-header{font-size:9pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;border-bottom:1px solid #999;padding-bottom:.04in;margin:.14in 0 .07in;page-break-after:avoid;}
.summary,.skills{font-size:10pt;line-height:1.5;}
.job{margin-bottom:.12in;page-break-inside:avoid;}
.job-header{display:flex;justify-content:space-between;align-items:baseline;}
.job-company{font-size:11pt;font-weight:700;}
.job-dates{font-size:9pt;color:#444;white-space:nowrap;}
.job-meta{font-size:9.5pt;font-style:italic;color:#333;margin-bottom:.04in;}
.job-bullets{padding-left:.17in;margin:0;}
.job-bullets li{font-size:9.5pt;line-height:1.45;margin-bottom:.03in;}
.edu{font-size:10pt;margin-bottom:.03in;}
@media print{a{color:inherit!important;text-decoration:none!important;}}
</style></head><body>
<div class="header-name">${esc(r.name || '')}</div>
<div class="header-title">${esc(r.title || '')}</div>
<div class="header-contact">${contact.map(c => `<span>${esc(c)}</span>`).join('')}</div>
<hr />
${r.summary ? `<div class="section-header">${esc(r.summaryHeading || L.summary)}</div><p class="summary">${esc(r.summary)}</p>` : ''}
${keyProf}
${keyAct}
${skills}
${experience ? `<div class="section-header">${L.experience}</div>${experience}` : ''}
${achievements}
${education ? `<div class="section-header">${L.education}</div>${education}` : ''}
${certs}
</body></html>`
}
