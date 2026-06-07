// Interview Tracker storage (free). localStorage + best-effort Supabase sync for
// signed-in users (mirrors analysesSync). Records hold a camera snapshot + transcript.
import { supabase } from './supabase.js'

const LS = 'cc_interviews'

export function loadInterviews() {
  try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] }
}
function saveLocal(list) { try { localStorage.setItem(LS, JSON.stringify(list)) } catch {} }

async function uid() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

export async function saveInterview(rec) {
  const next = [rec, ...loadInterviews().filter(i => i.id !== rec.id)]
  saveLocal(next)
  const user_id = await uid()
  if (user_id) { try { await supabase.from('interviews').upsert({ user_id, id: rec.id, data: rec }) } catch {} }
  return next
}

export async function removeInterview(id) {
  const next = loadInterviews().filter(i => i.id !== id)
  saveLocal(next)
  const user_id = await uid()
  if (user_id) { try { await supabase.from('interviews').delete().eq('user_id', user_id).eq('id', id) } catch {} }
  return next
}

// Merge cloud into local for signed-in users; returns merged list (or local if offline).
export async function syncInterviews() {
  if (!supabase) return loadInterviews()
  const { data, error } = await supabase.from('interviews').select('data').order('created_at', { ascending: false })
  if (error) return loadInterviews()
  const remote = (data || []).map(r => r.data).filter(Boolean)
  const byId = new Map(remote.map(r => [r.id, r]))
  for (const l of loadInterviews()) if (!byId.has(l.id)) byId.set(l.id, l)
  const merged = [...byId.values()].sort((a, b) => (b.date || 0) - (a.date || 0))
  saveLocal(merged)
  return merged
}

// Best-effort company logo via Clearbit (by guessed domain). The <img> falls back
// to an initials tile on error.
export function companyLogo(company) {
  if (!company) return ''
  const domain = company.toLowerCase().replace(/\b(inc|llc|ltd|corp|co|company|gmbh|sa|ltda)\b/g, '').replace(/[^a-z0-9]/g, '')
  return domain ? `https://logo.clearbit.com/${domain}.com` : ''
}
