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
function saveLocal(list) { try { localStorage.setItem(LS, JSON.stringify(list)) } catch {} }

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
// can be re-fed to the analyzer as source material.
export function resumeToText(r) {
  if (!r) return ''
  const out = []
  if (r.name) out.push(r.name)
  if (r.title) out.push(r.title)
  const contact = [r.location, r.email, r.phone, ...(r.links || []).map(l => l.url || l.label)].filter(Boolean)
  if (contact.length) out.push(contact.join(' · '))
  if (r.summary) out.push('', 'SUMMARY', r.summary)
  if (r.skills?.length) out.push('', 'SKILLS', r.skills.join(', '))
  if (r.achievements?.length) out.push('', 'ACHIEVEMENTS', ...r.achievements.map(a => `- ${a}`))
  if (r.experience?.length) {
    out.push('', 'EXPERIENCE')
    for (const e of r.experience) {
      out.push(`${e.role || ''} — ${e.company || ''} (${e.dates || ''})${e.location ? ', ' + e.location : ''}`.trim())
      for (const b of (e.bullets || [])) out.push(`  - ${b}`)
    }
  }
  if (r.education?.length) {
    out.push('', 'EDUCATION')
    for (const ed of r.education) out.push(`${ed.degree || ''}, ${ed.school || ''} (${ed.year || ''})`.trim())
  }
  if (r.certifications?.length) out.push('', 'CERTIFICATIONS', ...r.certifications.map(c => `- ${c}`))
  return out.join('\n').trim()
}
