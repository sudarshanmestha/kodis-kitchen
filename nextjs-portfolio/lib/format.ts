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
