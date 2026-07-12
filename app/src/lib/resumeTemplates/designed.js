// Designed résumé (navy 2-column). Faithful port of the canonical template used
// in fefoabreu's own résumés: navy header with credential chips + photo, then a
// 1.85fr/1fr grid whose LEFT column carries Summary → Key Professional Skills →
// Key Activities → Career Journey (narrative) → Academic Background, and whose
// RIGHT sidebar carries Key Achievements → Skills (grouped) → Anchor Accounts →
// Partner Network → Certifications → Languages → Voices → Hobbies. Every section
// is CONDITIONAL — it renders only when the résumé actually has that content.
// render(resume, { palette, photo }) → full printable HTML string (selectable text).
import { getLang } from '../../i18n.jsx'

// Section headings follow the app language so a PT-BR résumé is PT end-to-end.
const LABELS = {
  en: {
    summary: 'Summary', keyProfSkills: 'Key Professional Skills', keyActivities: 'Key Activities & Programs',
    journey: 'Career Journey', academic: 'Academic Background', achievements: 'Key Achievements',
    skills: 'Skills', anchors: 'Anchor Accounts', partners: 'Partner Network',
    certifications: 'Certifications', languages: 'Languages', voices: 'Voices', hobbies: 'Hobbies & Interests',
  },
  pt: {
    summary: 'Resumo', keyProfSkills: 'Habilidades Profissionais', keyActivities: 'Atividades & Programas',
    journey: 'Trajetória', academic: 'Formação Acadêmica', achievements: 'Principais Conquistas',
    skills: 'Habilidades', anchors: 'Principais Contas', partners: 'Rede de Parceiros',
    certifications: 'Certificações', languages: 'Idiomas', voices: 'Depoimentos', hobbies: 'Hobbies & Interesses',
  },
}

const PALETTES = {
  blue:   { name: 'Something Blue',       swatch: '#0f1e3c', navy: '#0f1e3c', accent: '#1e6fd9', sidebar: '#eef4fd', text: '#1c2030', muted: '#6b7280', tagBg: 'rgba(30,111,217,.08)', tagBorder: 'rgba(30,111,217,.22)', star: '#c8a96e' },
  green:  { name: 'Geniuses Pick Green', swatch: '#2f4a39', navy: '#22382b', accent: '#3a5a46', sidebar: '#eaf1ec', text: '#1a2922', muted: '#566b5f', tagBg: 'rgba(34,56,43,.09)', tagBorder: 'rgba(34,56,43,.28)', star: '#b08d57' },
  pastel: { name: 'Career Coach Pastel', swatch: '#92400e', navy: '#92400e', accent: '#92400e', sidebar: '#e2d9cc', text: '#2c1f14', muted: '#8c7556', tagBg: 'rgba(146,64,14,.10)', tagBorder: 'rgba(146,64,14,.28)', star: '#c8a96e' },
  teal:   { name: 'Keep it teal',        swatch: '#115e59', navy: '#115e59', accent: '#0d9488', sidebar: '#e7f4f2', text: '#132e2b', muted: '#557370', tagBg: 'rgba(13,148,136,.09)', tagBorder: 'rgba(13,148,136,.26)', star: '#c8a96e' },
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const nonEmpty = a => Array.isArray(a) ? a.filter(x => x && (typeof x === 'string' ? x.trim() : (x.text || x.name || x.label || x.quote || x.category || x.items?.length))) : []

// Language proficiency → bar fill %. Tolerant of EN + PT labels.
function levelPct(level = '') {
  const l = String(level).toLowerCase()
  if (/nativ|mother/.test(l)) return 100
  if (/fluen|fluent/.test(l)) return 92
  if (/advan|avanç/.test(l)) return 84
  if (/profic|profis/.test(l)) return 76
  if (/interm/.test(l)) return 60
  if (/convers/.test(l)) return 48
  if (/bas|básic|begin|inici/.test(l)) return 32
  return 62
}

// Small inline glyphs for the contact row (print-safe, inherit currentColor).
const ICON = {
  phone: '<svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:3px;opacity:.85"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:3px;opacity:.85"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
}

export const PALETTE_OPTIONS = Object.entries(PALETTES).map(([id, p]) => ({ id, name: p.name, swatch: p.swatch }))

// Normalize both the new (template) shape and the legacy shape into one object.
function coerce(r = {}) {
  const skillGroups = nonEmpty(r.skillGroups).map(g => ({ category: g.category || '', items: nonEmpty(g.items) }))
  // Legacy: a flat skills[] becomes one ungrouped cluster.
  if (!skillGroups.length && nonEmpty(r.skills).length) skillGroups.push({ category: '', items: nonEmpty(r.skills) })

  const certifications = nonEmpty(r.certifications).map(c => typeof c === 'string' ? { name: c, issuer: '' } : { name: c.name || '', issuer: c.issuer || '' })

  const experience = (r.experience || []).map(j => ({
    company: j.company || '', years: j.years || '', dates: j.dates || '',
    role: j.role || '', dept: j.dept || '', location: j.location || '',
    narrative: j.narrative || '', bullets: nonEmpty(j.bullets),
  })).filter(j => j.company || j.role || j.narrative || j.bullets.length)

  return {
    name: r.name || '', title: r.title || '',
    location: r.location || '', email: r.email || '', phone: r.phone || '',
    links: r.links || [],
    certChips: nonEmpty(r.certChips),
    summaryHeading: r.summaryHeading || '', summary: r.summary || '',
    keyProfessionalSkills: nonEmpty(r.keyProfessionalSkills).map(k => typeof k === 'string' ? { label: '', text: k } : { label: k.label || '', text: k.text || '' }),
    keyActivities: nonEmpty(r.keyActivities).map(k => typeof k === 'string' ? { label: '', text: k } : { label: k.label || '', text: k.text || '' }),
    achievements: nonEmpty(r.achievements),
    skillGroups, anchorAccounts: nonEmpty(r.anchorAccounts), partnerNetwork: nonEmpty(r.partnerNetwork),
    experience, education: (r.education || []).filter(e => e && (e.degree || e.school)),
    certifications,
    languages: nonEmpty(r.languages).map(l => ({ name: l.name || '', level: l.level || '' })),
    voices: nonEmpty(r.voices).map(v => ({ quote: v.quote || '', name: v.name || '', title: v.title || '' })),
    hobbies: nonEmpty(r.hobbies),
  }
}

export function render(rawResume = {}, { palette = 'blue', photo = null } = {}) {
  const p = PALETTES[palette] || PALETTES.blue
  const L = LABELS[getLang()] || LABELS.en
  const r = coerce(rawResume)

  // Contact row order mirrors the template: phone · email · site · linkedin · location.
  const linkItems = (r.links || []).map(l => (l && (l.url || l.label)) || '').filter(Boolean)
  const contact = [
    r.phone && `${ICON.phone}${esc(r.phone)}`,
    r.email && esc(r.email),
    ...linkItems.map(esc),
    r.location && `${ICON.pin}${esc(r.location)}`,
  ].filter(Boolean)

  const chips = arr => `<div class="tags">${arr.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>`
  const label = txt => `<div class="section-label">${esc(txt)}</div>`

  // ── LEFT COLUMN ──────────────────────────────────────────────────────────────
  const summary = r.summary
    ? `<div class="block">${label(r.summaryHeading || L.summary)}<p class="summary">${esc(r.summary)}</p></div>` : ''

  const keyProfSkills = r.keyProfessionalSkills.length
    ? `<div class="block">${label(L.keyProfSkills)}<ul class="lead-list">${r.keyProfessionalSkills.map(k =>
        `<li>${k.label ? `<strong>${esc(k.label)}:</strong> ` : ''}${esc(k.text)}</li>`).join('')}</ul></div>` : ''

  const keyActivities = r.keyActivities.length
    ? `<div class="block">${label(L.keyActivities)}${r.keyActivities.map(k =>
        `<p class="lead-para">${k.label ? `<strong>${esc(k.label)}:</strong> ` : ''}${esc(k.text)}</p>`).join('')}</div>` : ''

  const journey = r.experience.length
    ? `<div class="block">${label(L.journey)}${r.experience.map(j => `
      <div class="job">
        <div class="job-header">
          <div class="job-company">${esc(j.company)}${j.years ? `<span class="job-years"> · ${esc(j.years)}</span>` : ''}</div>
          <div class="job-dates">${esc(j.dates)}</div>
        </div>
        <div class="job-meta"><strong>${esc(j.role)}</strong>${j.dept ? ' · ' + esc(j.dept) : ''}${j.location ? ' · ' + esc(j.location) : ''}</div>
        ${j.narrative
          ? `<p class="job-narrative">${esc(j.narrative)}</p>`
          : (j.bullets.length ? `<ul class="job-bullets">${j.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : '')}
      </div>`).join('')}</div>` : ''

  const academic = r.education.length
    ? `<div class="block">${label(L.academic)}<div class="edu-grid">${r.education.map(e => `
      <div class="edu-item">
        <div class="edu-degree">${esc(e.degree)}</div>
        <div class="edu-school">${esc(e.school)}${e.honors ? ' · ' + esc(e.honors) : ''}${e.year ? ' · ' + esc(e.year) : ''}</div>
      </div>`).join('')}</div></div>` : ''

  // ── RIGHT SIDEBAR ────────────────────────────────────────────────────────────
  const achievements = r.achievements.length
    ? `<div class="block">${label(L.achievements)}${r.achievements.map(a =>
        `<div class="achievement"><span class="achievement-star">★</span><p>${esc(a)}</p></div>`).join('')}</div>` : ''

  const skills = r.skillGroups.length
    ? `<div class="block">${label(L.skills)}${r.skillGroups.map(g =>
        `${g.category ? `<div class="skill-cat">${esc(g.category)}</div>` : ''}${chips(g.items)}`).join('')}</div>` : ''

  const anchors = r.anchorAccounts.length ? `<div class="block">${label(L.anchors)}${chips(r.anchorAccounts)}</div>` : ''
  const partners = r.partnerNetwork.length ? `<div class="block">${label(L.partners)}${chips(r.partnerNetwork)}</div>` : ''

  const certs = r.certifications.length
    ? `<div class="block">${label(L.certifications)}${r.certifications.map(c =>
        `<div class="cert-item"><div class="cert-name">${esc(c.name)}</div>${c.issuer ? `<div class="cert-issuer">${esc(c.issuer)}</div>` : ''}</div>`).join('')}</div>` : ''

  const languages = r.languages.length
    ? `<div class="block">${label(L.languages)}${r.languages.map(l => `
      <div class="lang">
        <div class="lang-row"><span class="lang-name">${esc(l.name)}</span><span class="lang-level">${esc(l.level)}</span></div>
        <div class="lang-track"><div class="lang-fill" style="width:${levelPct(l.level)}%"></div></div>
      </div>`).join('')}</div>` : ''

  const voices = r.voices.length
    ? `<div class="block">${label(L.voices)}${r.voices.map(v => `
      <div class="voice">
        <p class="voice-quote">“${esc(v.quote)}”</p>
        <div class="voice-name">${esc(v.name)}</div>
        ${v.title ? `<div class="voice-title">${esc(v.title)}</div>` : ''}
      </div>`).join('')}</div>` : ''

  const hobbies = r.hobbies.length
    ? `<div class="block">${label(L.hobbies)}<ul class="hobby-list">${r.hobbies.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''

  const leftCol = [summary, keyProfSkills, keyActivities, journey, academic].join('')
  const rightCol = [achievements, skills, anchors, partners, certs, languages, voices, hobbies].join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" />
<title>${esc(r.name || 'Résumé')}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
<style>
:root{--navy:${p.navy};--accent:${p.accent};--sidebar:${p.sidebar};--text:${p.text};--muted:${p.muted};--star:${p.star};}
@page{size:letter;margin:0;}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'DM Sans',system-ui,sans-serif;color:var(--text);font-size:9.5pt;line-height:1.5;background:#fff;orphans:2;widows:2;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
/* Header */
.header{background:var(--navy);color:#fff;padding:.34in .42in .3in;display:flex;align-items:center;justify-content:space-between;gap:1rem;}
.header-name{font-size:25pt;font-weight:700;letter-spacing:-.02em;line-height:1.02;}
.header-contact{display:flex;flex-wrap:wrap;gap:.15rem .95rem;margin-top:.42rem;font-size:8pt;color:rgba(255,255,255,.72);align-items:center;}
.header-contact span{display:inline-flex;align-items:center;}
.header-chips{display:flex;flex-wrap:wrap;gap:.28rem;margin-top:.44rem;}
.header-chip{font-size:7pt;font-weight:600;letter-spacing:.06em;padding:.12rem .5rem;border:1px solid rgba(255,255,255,.42);border-radius:999px;color:rgba(255,255,255,.94);}
.header-photo{width:92px;height:92px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.9);flex-shrink:0;}
/* The sidebar tint is painted as a full-height gradient stripe on the grid
   container so a 2-page résumé keeps a clean sidebar on EVERY page. The 64.9%
   stop matches the 1.85fr/1fr split. */
.body{display:grid;grid-template-columns:1.85fr 1fr;background:linear-gradient(to right,#fff 0 64.9%,var(--sidebar) 64.9% 100%);-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.col-left{padding:.26in .28in .26in .42in;}
.col-right{padding:.26in .32in .26in .26in;}
.block{margin-bottom:.17in;break-inside:avoid-column;}
.section-label{font-size:7pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);border-bottom:1.5px solid var(--accent);padding-bottom:.14rem;margin-bottom:.3rem;break-after:avoid;page-break-after:avoid;}
/* Left column */
.summary{font-size:9pt;line-height:1.55;}
.lead-list{list-style:none;padding:0;margin:0;}
.lead-list li{font-size:8.7pt;line-height:1.5;margin-bottom:.09in;padding-left:.16in;position:relative;}
.lead-list li::before{content:"•";position:absolute;left:.02in;color:var(--accent);font-weight:700;}
.lead-para{font-size:8.7pt;line-height:1.52;margin-bottom:.09in;}
.lead-list strong,.lead-para strong{color:var(--text);font-weight:700;}
.job{margin-bottom:.15in;break-inside:avoid;}
.job-header{display:flex;justify-content:space-between;align-items:baseline;gap:.5rem;}
.job-company{font-size:11.5pt;font-weight:700;color:var(--navy);}
.job-years{font-size:8.5pt;font-weight:600;color:var(--accent);}
.job-dates{font-size:8pt;color:var(--muted);white-space:nowrap;}
.job-meta{font-size:8.5pt;color:var(--muted);margin:.03rem 0 .1rem;}
.job-meta strong{font-weight:600;color:var(--text);}
.job-narrative{font-size:8.9pt;line-height:1.5;}
.job-bullets{padding-left:.16in;margin:0;}
.job-bullets li{font-size:8.9pt;line-height:1.5;margin-bottom:.04in;}
.edu-grid{display:grid;grid-template-columns:1fr 1fr;gap:.06in .24in;}
.edu-item{break-inside:avoid;}
.edu-degree{font-size:9pt;font-weight:700;color:var(--navy);}
.edu-school{font-size:8pt;color:var(--muted);}
/* Sidebar shared */
.tags{display:flex;flex-wrap:wrap;gap:.2rem;margin-bottom:.04in;}
.tag{font-size:7.3pt;padding:.11rem .42rem;background:${p.tagBg};border:1px solid ${p.tagBorder};border-radius:10px;color:var(--navy);line-height:1.35;}
.achievement{display:flex;align-items:flex-start;gap:.34rem;margin-bottom:.11rem;break-inside:avoid;}
.achievement-star{color:var(--star);font-size:9pt;flex-shrink:0;line-height:1.4;}
.achievement p{font-size:8pt;line-height:1.45;}
.skill-cat{font-size:7.6pt;font-weight:700;color:var(--accent);margin:.07in 0 .05in;}
.skill-cat:first-of-type{margin-top:0;}
.cert-item{margin-bottom:.07in;break-inside:avoid;}
.cert-name{font-size:8.6pt;font-weight:700;color:var(--navy);line-height:1.25;}
.cert-issuer{font-size:7.4pt;color:var(--muted);}
.lang{margin-bottom:.09in;break-inside:avoid;}
.lang-row{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.05rem;}
.lang-name{font-size:8.4pt;font-weight:600;color:var(--navy);}
.lang-level{font-size:7.4pt;color:var(--muted);}
.lang-track{height:3px;border-radius:3px;background:${p.tagBorder};overflow:hidden;}
.lang-fill{height:100%;background:var(--accent);border-radius:3px;}
.voice{margin-bottom:.1in;padding:.09in .1in .09in .12in;background:${p.tagBg};border-left:2.5px solid var(--accent);border-radius:0 4px 4px 0;break-inside:avoid;}
.voice-quote{font-size:7.7pt;line-height:1.42;font-style:italic;color:var(--text);margin-bottom:.05in;}
.voice-name{font-size:7.9pt;font-weight:700;color:var(--navy);}
.voice-title{font-size:7pt;color:var(--muted);}
.hobby-list{list-style:none;padding:0;margin:0;}
.hobby-list li{font-size:8pt;line-height:1.5;padding-left:.14in;position:relative;color:var(--text);}
.hobby-list li::before{content:"·";position:absolute;left:.04in;color:var(--accent);font-weight:700;}
@media print{a{color:inherit!important;text-decoration:none!important;}}
</style></head><body>
<header class="header">
  <div class="header-text">
    <div class="header-name">${esc(r.name || '')}</div>
    <div class="header-contact">${contact.map(c => `<span>${c}</span>`).join('')}</div>
    ${r.certChips.length ? `<div class="header-chips">${r.certChips.map(c => `<span class="header-chip">${esc(c)}</span>`).join('')}</div>` : ''}
  </div>
  ${photo ? `<img class="header-photo" src="${photo}" alt="" />` : ''}
</header>
<div class="body">
  <div class="col-left">${leftCol}</div>
  <div class="col-right">${rightCol}</div>
</div>
</body></html>`
}
