// Browser only: opens Razorpay's payment window.

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

/** From Django. The amount is in paise. */
export type Order = { keyId: string; orderId: string; amount: number; currency: string }

/** Proof of a payment, which Django must check before it is trusted. */
export type CheckoutPayment = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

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

/** Resolves with the payment, or null if the customer closes the window. */
export async function openCheckout(
  order: Order,
  { name, phone, description }: { name: string; phone: string; description: string },
): Promise<CheckoutPayment | null> {
  const Razorpay = await loadCheckout()
  return new Promise((resolve) => {
    new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Kodi's Kitchen",
      description,
      prefill: { name, contact: `+91${phone.replace(/\D/g, '').slice(-10)}` },
      theme: { color: '#0B4A8F' },
      handler: resolve,
      modal: { ondismiss: () => resolve(null) },
    }).open()
  })
}
