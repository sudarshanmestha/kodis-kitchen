import { callDjango } from '@/lib/wallet-server'

/**
 * Razorpay sends the customer's browser here after a payment. Checks the payment with
 * Django, then returns to the payment page to show the result.
 */
export async function POST(request: Request) {
  const plan = new URL(request.url).searchParams.get('plan') ?? ''
  const form = await request.formData()
  const paymentId = form.get('razorpay_payment_id')

  let result = 'failed'
  // Without a signature this is a failed payment, not one to check.
  if (paymentId && form.get('razorpay_signature')) {
    const response = await callDjango('payments/verify/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(form)),
    })
    if (!response.ok) result = 'unconfirmed'
    else result = (await response.json()).added ? 'added' : 'paid'
  }

  const query = new URLSearchParams({ result })
  if (result === 'unconfirmed') query.set('payment', String(paymentId))
  // 303 turns Razorpay's POST into a normal page visit.
  return new Response(null, {
    status: 303,
    headers: { Location: `/pay/${encodeURIComponent(plan)}?${query}` },
  })
}
