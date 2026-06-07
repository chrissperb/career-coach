// Creates a Stripe Checkout Session for the $5 lifetime Pro unlock.
// Requires the caller's Supabase JWT (to tie the payment to their account).
import Stripe from 'npm:stripe@^16'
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

    const body = await req.json().catch(() => ({}))
    const returnTo = (body.returnTo || 'https://fefoabreu.me/career-coach/').split('?')[0]

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: 'Career Coach Pro — lifetime' },
          unit_amount: 500,
        },
        quantity: 1,
      }],
      client_reference_id: user.id,
      metadata: { user_id: user.id },
      success_url: `${returnTo}?paid=1`,
      cancel_url: `${returnTo}?paid=0`,
    })
    return json({ url: session.url })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
