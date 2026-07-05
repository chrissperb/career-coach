// "I landed the job" reports — pay-it-forward landings. localStorage +
// best-effort Supabase sync for signed-in users (mirrors interviews.js).
// A report: { id, name, initials, avatarBg, jobTitle, company, landedAt (ISO),
// quote?, linkedin, hof, donated? }
import { supabase } from './supabase.js'

const LS = 'cc_landed'

export function loadLanded() {
  try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] }
}
function saveLocal(list) { try { localStorage.setItem(LS, JSON.stringify(list)) } catch {} }

async function uid() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

export async function saveLanded(rec) {
  const next = [rec, ...loadLanded().filter(r => r.id !== rec.id)]
  saveLocal(next)
  const user_id = await uid()
  if (user_id) { try { await supabase.from('landed_reports').upsert({ user_id, id: rec.id, data: rec }) } catch {} }
  return next
}

// Merge cloud into local for signed-in users; returns merged list (or local if offline).
export async function syncLanded() {
  if (!supabase) return loadLanded()
  try {
    const { data, error } = await supabase.from('landed_reports').select('data').order('created_at', { ascending: false })
    if (error) return loadLanded()
    const remote = (data || []).map(r => r.data).filter(Boolean)
    const byId = new Map(remote.map(r => [r.id, r]))
    for (const l of loadLanded()) if (!byId.has(l.id)) byId.set(l.id, l)
    const merged = [...byId.values()].sort((a, b) => new Date(b.landedAt || 0) - new Date(a.landedAt || 0))
    saveLocal(merged)
    return merged
  } catch { return loadLanded() }
}

// ── The public wall ─────────────────────────────────────────────────────────
// Submissions go through the trial Edge Function (validated, HoF recomputed
// server-side, rate-limited); reads come straight from the anon-readable
// landing_wall table. Both are best-effort — the flow never blocks on them.
export async function submitToWall(report) {
  const { TRIAL_URL } = await import('../config.js')
  const { trialHeaders } = await import('./api.js')
  if (!TRIAL_URL) return null
  try {
    const res = await fetch(TRIAL_URL, {
      method: 'POST', headers: await trialHeaders(),
      body: JSON.stringify({ kind: 'landed_report', report }),
    })
    if (!res.ok) return null
    const d = await res.json()
    return d?.data ? { id: d.id, ...d.data } : null
  } catch { return null }
}

export async function loadWall(limit = 60) {
  if (!supabase) return []
  try {
    const { data, error } = await supabase
      .from('landing_wall')
      .select('id, data')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) return []
    return (data || []).map(r => ({ id: r.id, ...r.data })).filter(r => r.jobTitle && r.company)
  } catch { return [] }
}

// Big-brand list that triggers the Hall of Fame moment on report.
export const HOF_BRANDS = ['Apple', 'Microsoft', 'Google', 'Amazon', 'Tesla', 'Meta', 'NBA', 'NFL', 'MLB', 'JPMorgan', 'Visa', 'Mastercard', 'Capital One', 'Nike', 'Adidas', 'Netflix', 'Nintendo', 'Disney', 'Ferrari']
export const isHallOfFame = company =>
  HOF_BRANDS.some(b => (company || '').toLowerCase().includes(b.toLowerCase()))

export const initialsOf = name =>
  (name || '').trim().split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'CC'

// ── The Landing Zone seed wall (design handoff data) — real reports pin on top ──
export const CHRONICLE_ISSUES = [
  { id: '2026-07', date: 'July 2, 2026', vol: 'Vol. II', no: 'No. 128', stories: [
    { name: 'Marina Duarte', initials: 'MD', avatarBg: '#7c3aed', jobTitle: 'Senior Product Designer', company: 'Shopify', landed: 'Jun 28, 2026', linkedin: '#', quote: '“After 214 days of searching, the post-its finally paid off.”' },
    { name: 'Devon Carter', initials: 'DC', avatarBg: '#0ea5e9', jobTitle: 'Staff Engineer', company: 'Atlassian', landed: 'Jun 25, 2026', linkedin: '#', quote: '“Rehearsed the mock interview nine times. Worth it.”' },
    { name: 'Aisha Okonkwo', initials: 'AO', avatarBg: '#16a34a', jobTitle: 'Data Science Manager', company: 'Spotify', landed: 'Jun 21, 2026', linkedin: '#', quote: '“The prep dossier read my panel like a book.”' },
    { name: 'Lucas Ferreira', initials: 'LF', avatarBg: '#d97706', jobTitle: 'Engenheiro de Plataforma', company: 'Nubank', landed: 'Jun 18, 2026', linkedin: '#', quote: '“Voltei para pagar adiante. Próximo da fila, é sua vez.”' },
    { name: 'Grace Lin', initials: 'GL', avatarBg: '#dc2626', jobTitle: 'Program Manager', company: 'Apple', landed: 'Jun 15, 2026', linkedin: '#', hof: true, quote: '“From layoff to Cupertino in five months.”' },
    { name: 'Tomás Rivera', initials: 'TR', avatarBg: '#2563eb', jobTitle: 'Delivery Lead', company: 'Globant', landed: 'Jun 10, 2026', linkedin: '#', quote: '“Donated my first week’s coffee budget. Pay it forward.”' },
  ] },
  { id: '2026-06', date: 'June 4, 2026', vol: 'Vol. II', no: 'No. 127', stories: [
    { name: 'Priya Nadkarni', initials: 'PN', avatarBg: '#7c3aed', jobTitle: 'Engineering Manager', company: 'Netflix', landed: 'May 30, 2026', linkedin: '#', hof: true, quote: '“The rolodex kept my six panels straight.”' },
    { name: 'Sam Whitfield', initials: 'SW', avatarBg: '#16a34a', jobTitle: 'Solutions Architect', company: 'Databricks', landed: 'May 22, 2026', linkedin: '#', quote: '“96% match. The gauge doesn’t lie.”' },
    { name: 'Carla Mendes', initials: 'CM', avatarBg: '#d97706', jobTitle: 'Gerente de RH', company: 'Itaú', landed: 'May 17, 2026', linkedin: '#', quote: '“Do análise ao sim em seis semanas.”' },
  ] },
  { id: '2026-05', date: 'May 7, 2026', vol: 'Vol. II', no: 'No. 126', stories: [
    { name: 'Wei Zhang', initials: 'WZ', avatarBg: '#0ea5e9', jobTitle: 'Sports Analytics Lead', company: 'NBA', landed: 'Apr 29, 2026', linkedin: '#', hof: true, quote: '“Courtside data. Dream job, literally.”' },
    { name: 'Olivia Brooks', initials: 'OB', avatarBg: '#dc2626', jobTitle: 'UX Researcher', company: 'Duolingo', landed: 'Apr 20, 2026', linkedin: '#', quote: '“The cue cards were my secret weapon.”' },
  ] },
  { id: '2025-11', date: 'November 5, 2025', vol: 'Vol. I', no: 'No. 120', stories: [
    { name: 'Fernando Abreu', initials: 'FA', avatarBg: '#d97706', jobTitle: 'Principal Program Manager', company: 'Microsoft', landed: 'Oct 28, 2025', linkedin: '#', hof: true, quote: '“I built this platform on my own comeback. It works.”' },
  ] },
]

export const HALL_OF_FAME_SEED = [
  { name: 'Grace Lin', company: 'Apple', industry: 'Tech', date: 'Jun 2026', avatarBg: '#dc2626', initials: 'GL' },
  { name: 'Priya Nadkarni', company: 'Netflix', industry: 'Entertainment', date: 'May 2026', avatarBg: '#7c3aed', initials: 'PN' },
  { name: 'Wei Zhang', company: 'NBA', industry: 'Sports', date: 'Apr 2026', avatarBg: '#0ea5e9', initials: 'WZ' },
  { name: 'Marcus Lee', company: 'Nike', industry: 'Retail', date: 'Mar 2026', avatarBg: '#16a34a', initials: 'ML' },
  { name: 'Dana Kim', company: 'JPMorgan', industry: 'Banking', date: 'Feb 2026', avatarBg: '#2563eb', initials: 'DK' },
  { name: 'Rafael Souza', company: 'Nintendo', industry: 'Gaming', date: 'Jan 2026', avatarBg: '#dc2626', initials: 'RS' },
  { name: 'Fernando Abreu', company: 'Microsoft', industry: 'Tech', date: 'Oct 2025', avatarBg: '#d97706', initials: 'FA' },
]
