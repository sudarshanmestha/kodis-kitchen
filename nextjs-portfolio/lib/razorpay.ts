// Browser only: opens Razorpay's payment window.

import type { Plan } from './types'

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

/** From Django. The amount is in paise. */
export type Order = { keyId: string; orderId: string; amount: number; currency: string }

type Checkout = new (options: object) => { open: () => void }

declare global {
  interface Window {
    Razorpay?: Checkout
  }
}

function loadCheckout(): Promise<Checkout> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay)
    const fail = () => reject(new Error('Razorpay did not open. Please try again.'))
    const script = document.createElement('script')
    script.src = SCRIPT
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail())
    script.onerror = fail
    document.head.append(script)
  })
}

/**
 * The bank's page opens in this tab, because browsers often block a second window.
 * After a payment Razorpay leaves this page for /api/pay/callback, so this only
 * resolves when the customer closes the payment window.
 */
export async function openCheckout(
  order: Order,
  { name, phone, plan }: { name?: string; phone: string; plan: Plan },
): Promise<void> {
  const Razorpay = await loadCheckout()
  return new Promise((resolve) => {
    new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Kodi's Kitchen",
      description: `${plan.name} plan`,
      prefill: { name, contact: `+91${phone.replace(/\D/g, '').slice(-10)}` },
      theme: { color: '#0B4A8F' },
      redirect: true,
      callback_url: `${location.origin}/api/pay/callback?plan=${encodeURIComponent(plan.id)}`,
      modal: { ondismiss: () => resolve() },
    }).open()
  })
}
