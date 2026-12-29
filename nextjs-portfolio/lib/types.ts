// These shapes are also the JSON contract for the Django API (see doc/backend-api.md).

/** Empty until the kitchen confirms whether the dish is veg. */
export type DishKind = 'veg' | 'non-veg' | ''

export type MenuItem = {
  name: string
  kind: DishKind
  /** One price, or one per size (half/full, quarter/half/full), in rupees. */
  prices: number[]
  /** Shown when there is no fixed price, for example "Seasonal". */
  priceText: string
  description: string
}

export type MenuCard = {
  title: string
  note: string
  tone: 'green' | 'blue' | 'white' | 'yellow' | 'orange'
  items: MenuItem[]
}

export type MenuGroup = {
  /** Used as the section's #anchor. */
  id: string
  /** Short name for the sticky navigation. */
  chip: string
  title: string
  /** Desktop columns, each holding a stack of cards. */
  columns: MenuCard[][]
}

export type DietJuice = {
  name: string
  nameKn: string
  price: number
  color: string
  benefits: { en: string; kn: string }[]
}

export type Menu = { dietJuices: DietJuice[]; groups: MenuGroup[] }

export type Plan = {
  id: string
  name: string
  days: number
  price: number
  coupon: number
  /** Chosen when the page opens. */
  featured: boolean
}
