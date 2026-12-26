import type { MenuItem } from './types'

export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

export const itemPrice = ({ prices, priceText }: MenuItem) =>
  prices.length ? prices.map(rupees).join(' / ') : priceText
