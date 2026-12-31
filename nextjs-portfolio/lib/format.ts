import type { MenuItem } from './types'

export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

export const itemPrice = ({ prices, priceText }: MenuItem) =>
  prices.length ? prices.map(rupees).join(' / ') : priceText

/** "2027-01-27", or a date with a time, becomes "27 January" in India. */
export const dayMonth = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Kolkata',
  })

export const clockTime = (isoDateTime: string) =>
  new Date(isoDateTime).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })

/** "15 March 2027" */
export const fullDate = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

/** Accepts spaces, dashes, +91 and a leading 0. */
export const isMobile = (text: string) => /^(\+?91|0)?[6-9]\d{9}$/.test(text.replace(/[\s-]/g, ''))

/** "+91 9876543210" becomes "98765 43210". */
export const spacedPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '').slice(-10)
  return `${digits.slice(0, 5)} ${digits.slice(5)}`
}
