// Per-user encrypted secret sync (zero-knowledge: only ciphertext is stored).
// Table user_secrets(user_id pk, provider, model, key_ciphertext, key_iv, key_salt, updated_at)
// is protected by RLS (user_id = auth.uid()).
import { supabase } from './supabase.js'

export async function loadSecret() {
  if (!supabase) return null
  const { data, error } = await supabase.from('user_secrets').select('*').maybeSingle()
  if (error) return null
  return data // null when the user has nothing saved yet
}

export async function saveSecret({ provider, model, ciphertext, iv, salt }) {
  if (!supabase) throw new Error('Accounts are not configured.')
  const { data } = await supabase.auth.getUser()
  const user_id = data?.user?.id
  if (!user_id) throw new Error('Sign in to save to your account.')
  const { error } = await supabase.from('user_secrets').upsert({
    user_id, provider, model,
    key_ciphertext: ciphertext, key_iv: iv, key_salt: salt,
    updated_at: new Date().toISOString(),
  })
  if (error) throw new Error(error.message)
}

export async function clearSecret() {
  if (!supabase) return
  const { data } = await supabase.auth.getUser()
  const user_id = data?.user?.id
  if (user_id) await supabase.from('user_secrets').delete().eq('user_id', user_id)
}
