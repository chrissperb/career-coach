// Résumé library: résumés the user uploaded, fetched, pasted, or built — kept so
// they can be re-applied against a new job description without re-uploading.
// localStorage-first; best-effort Supabase sync for signed-in users (mirrors
// analysesSync / interviews). No-ops cleanly when signed out or offline.
import { supabase } from './supabase.js'

const LS = 'cc_resumes'
const MAX = 30 // keep the most recent N to avoid unbounded growth

// Display helpers, shared by every résumé-library UI (New Analysis picker,
// Résumé/Website builders) so a saved résumé reads the same everywhere.
export const SOURCE_LABEL = { upload: 'Uploaded', url: 'From URL', builder: 'Built', paste: 'Pasted' }
export const fmtResumeDate = ms => { try { return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) } catch { return '' } }

export function loadResumes() {
  try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] }
}
// Every mutation fires a window event so every open résumé list (Builder rail,
// SavedResumePicker, New Analysis) refreshes live — a delete in one reflects in
// all the others without a reload.
export const RESUMES_EVENT = 'cc:resumes-changed'
function saveLocal(list) {
  try { localStorage.setItem(LS, JSON.stringify(list)) } catch {}
  try { window.dispatchEvent(new CustomEvent(RESUMES_EVENT, { detail: list })) } catch {}
}
// Subscribe to résumé-library changes; returns an unsubscribe fn.
export function onResumesChanged(fn) {
  const h = e => fn(e.detail || loadResumes())
  window.addEventListener(RESUMES_EVENT, h)
  return () => window.removeEventListener(RESUMES_EVENT, h)
}

async function uid() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Save (or update) a résumé. Dedupes by identical text: re-adding the same
// content just bumps the existing entry to the top instead of piling up copies.
export async function saveResume(rec) {
  const list = loadResumes()
  const norm = (rec.text || '').trim()
  const existing = list.find(r => r.id === rec.id) ||
    (norm && list.find(r => (r.text || '').trim() === norm))

  const entry = existing ? { ...existing, ...rec, id: existing.id } : rec
  const next = [entry, ...list.filter(r => r.id !== entry.id)].slice(0, MAX)
  saveLocal(next)

  const user_id = await uid()
  if (user_id && entry.id) {
    try { await supabase.from('resumes').upsert({ user_id, id: entry.id, data: entry, updated_at: new Date().toISOString() }) } catch {}
  }
  return next
}

export async function removeResume(id) {
  const next = loadResumes().filter(r => r.id !== id)
  saveLocal(next)
  const user_id = await uid()
  if (user_id) { try { await supabase.from('resumes').delete().eq('user_id', user_id).eq('id', id) } catch {} }
  return next
}

// Merge cloud into local for signed-in users, pushing any local-only résumés up
// (so the first sign-in carries them across). Returns the merged list, or the
// local list when signed out / offline.
export async function syncResumes() {
  const user_id = await uid()
  if (!user_id) return loadResumes()
  const { data, error } = await supabase.from('resumes').select('data').order('updated_at', { ascending: false })
  if (error) return loadResumes()

  const remote = (data || []).map(r => r.data).filter(Boolean)
  const byId = new Map(remote.map(r => [r.id, r]))
  for (const l of loadResumes()) {
    if (!byId.has(l.id)) {
      byId.set(l.id, l)
      try { await supabase.from('resumes').upsert({ user_id, id: l.id, data: l, updated_at: new Date().toISOString() }) } catch {}
    }
  }
  const merged = [...byId.values()].sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, MAX)
  saveLocal(merged)
  return merged
}

// Plain-text serialization of a structured résumé (from the Résumé Builder) so it
// can be re-fed to the analyzer as source material. Covers the full designed
// template so a re-run analysis (or re-build) keeps every section's content —
// tolerant of both the new shape and the legacy one.
export function resumeToText(r) {
  if (!r) return ''
  const out = []
  const certName = c => typeof c === 'string' ? c : [c?.name, c?.issuer].filter(Boolean).join(' — ')
  if (r.name) out.push(r.name)
  if (r.title) out.push(r.title)
  const contact = [r.location, r.email, r.phone, ...(r.links || []).map(l => l.url || l.label)].filter(Boolean)
  if (contact.length) out.push(contact.join(' · '))
  if (r.certChips?.length) out.push(`Credentials: ${r.certChips.join(' · ')}`)
  if (r.summary) out.push('', (r.summaryHeading || 'SUMMARY').toUpperCase(), r.summary)
  if (r.keyProfessionalSkills?.length) {
    out.push('', 'KEY PROFESSIONAL SKILLS')
    for (const k of r.keyProfessionalSkills) out.push(`- ${k.label ? k.label + ': ' : ''}${k.text || ''}`.trim())
  }
  if (r.keyActivities?.length) {
    out.push('', 'KEY ACTIVITIES & PROGRAMS')
    for (const k of r.keyActivities) out.push(`- ${k.label ? k.label + ': ' : ''}${k.text || ''}`.trim())
  }
  if (r.achievements?.length) out.push('', 'KEY ACHIEVEMENTS', ...r.achievements.map(a => `- ${a}`))
  if (r.skillGroups?.length) {
    out.push('', 'SKILLS')
    for (const g of r.skillGroups) out.push(`${g.category ? g.category + ': ' : ''}${(g.items || []).join(', ')}`.trim())
  } else if (r.skills?.length) out.push('', 'SKILLS', r.skills.join(', '))
  if (r.anchorAccounts?.length) out.push('', 'ANCHOR ACCOUNTS', r.anchorAccounts.join(' · '))
  if (r.partnerNetwork?.length) out.push('', 'PARTNER NETWORK', r.partnerNetwork.join(' · '))
  if (r.experience?.length) {
    out.push('', 'CAREER JOURNEY')
    for (const e of r.experience) {
      out.push(`${e.role || ''} — ${e.company || ''}${e.years ? ' · ' + e.years : ''} (${e.dates || ''})${e.location ? ', ' + e.location : ''}`.trim())
      if (e.narrative) out.push(`  ${e.narrative}`)
      for (const b of (e.bullets || [])) out.push(`  - ${b}`)
    }
  }
  if (r.education?.length) {
    out.push('', 'ACADEMIC BACKGROUND')
    for (const ed of r.education) out.push(`${ed.degree || ''}, ${ed.school || ''}${ed.honors ? ' · ' + ed.honors : ''} (${ed.year || ''})`.trim())
  }
  if (r.certifications?.length) out.push('', 'CERTIFICATIONS', ...r.certifications.map(c => `- ${certName(c)}`))
  if (r.languages?.length) out.push('', 'LANGUAGES', ...r.languages.map(l => `- ${l.name || ''}: ${l.level || ''}`.trim()))
  if (r.voices?.length) out.push('', 'VOICES', ...r.voices.map(v => `- "${v.quote || ''}" — ${v.name || ''}${v.title ? ', ' + v.title : ''}`))
  if (r.hobbies?.length) out.push('', 'HOBBIES & INTERESTS', ...r.hobbies.map(h => `- ${h}`))
  return out.join('\n').trim()
}
