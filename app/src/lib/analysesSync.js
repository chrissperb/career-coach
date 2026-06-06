// Cross-device analysis sync (Pro). No-ops when Supabase isn't configured or the
// user is signed out, so anonymous use stays localStorage-only.
import { supabase } from './supabase.js'

async function uid() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

export async function pullAnalyses() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('analyses')
    .select('data, updated_at')
    .order('updated_at', { ascending: false })
  if (error) return []
  return (data || []).map(r => r.data).filter(Boolean)
}

export async function pushAnalysis(analysis) {
  const user_id = await uid()
  if (!user_id || !analysis?.id) return
  await supabase.from('analyses').upsert({
    user_id, id: analysis.id, data: analysis, updated_at: new Date().toISOString(),
  })
}

export async function removeAnalysis(id) {
  const user_id = await uid()
  if (!user_id) return
  await supabase.from('analyses').delete().eq('user_id', user_id).eq('id', id)
}
