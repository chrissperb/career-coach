// "Free trial on me" — comps lifetime Pro to the signed-in caller (no payment).
// Temporary launch promo; requires the user's Supabase JWT.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json', ...cors } })
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    const { data } = await admin.auth.getUser(token || '')
    const user = data?.user
    if (!user) return json({ error: 'Sign in required' }, 401)
    await admin.from('pro_users').upsert({ user_id: user.id, provider: 'trial', since: new Date().toISOString() })
    return json({ pro: true })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
