// Verifies a PayPal order (captured client-side via the JS SDK) and grants Pro.
// Requires the caller's Supabase JWT. PAYPAL_API_BASE defaults to live.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json', ...cors } })

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const BASE = Deno.env.get('PAYPAL_API_BASE') || 'https://api-m.paypal.com'

async function paypalToken() {
  const auth = btoa(`${Deno.env.get('PAYPAL_CLIENT_ID')}:${Deno.env.get('PAYPAL_SECRET')}`)
  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  return (await res.json()).access_token
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    const { data } = await admin.auth.getUser(token || '')
    const user = data?.user
    if (!user) return json({ error: 'Sign in required' }, 401)

    const { orderID } = await req.json()
    if (!orderID) return json({ error: 'Missing orderID' }, 400)

    const access = await paypalToken()
    const res = await fetch(`${BASE}/v2/checkout/orders/${orderID}`, {
      headers: { Authorization: `Bearer ${access}` },
    })
    const order = await res.json()
    const unit = order?.purchase_units?.[0]?.amount
    const ok = order?.status === 'COMPLETED' && unit?.currency_code === 'USD' && Number(unit?.value) >= 5

    if (!ok) return json({ error: 'Payment not completed', status: order?.status }, 402)

    await admin.from('pro_users').upsert({ user_id: user.id, provider: 'paypal', since: new Date().toISOString() })
    return json({ pro: true })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
