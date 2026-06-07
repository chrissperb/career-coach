// Stripe webhook → grants lifetime Pro on a completed checkout. No JWT (Stripe
// signs the request); deployed with verify_jwt=false.
import Stripe from 'npm:stripe@^16'
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const cryptoProvider = Stripe.createSubtleCryptoProvider()

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature')
  const body = await req.text()
  let event
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, sig!, Deno.env.get('STRIPE_WEBHOOK_SECRET')!, undefined, cryptoProvider,
    )
  } catch (e) {
    return new Response(`Webhook signature error: ${(e as Error).message}`, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const s = event.data.object as any
    const userId = s.client_reference_id || s.metadata?.user_id
    if (userId) {
      await admin.from('pro_users').upsert({ user_id: userId, provider: 'stripe', since: new Date().toISOString() })
    }
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'content-type': 'application/json' } })
})
