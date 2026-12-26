import menuData from './data/menu.json'
import plansData from './data/plans.json'
import type { Menu, Plan } from './types'

const REVALIDATE_SECONDS = 60

/** Reads from Django when DJANGO_API_URL is set, otherwise from the local JSON. */
async function load<T>(path: string, local: T): Promise<T> {
  const base = process.env.DJANGO_API_URL?.replace(/\/+$/, '')
  if (!base) return local

  const url = `${base}${path}`
  const response = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } })
  // Fail loudly: quietly falling back to local data could show out-of-date prices.
  if (!response.ok) throw new Error(`${url} responded with ${response.status}`)
  return response.json() as Promise<T>
}

export const getMenu = () => load<Menu>('/api/menu/', menuData as Menu)
export const getPlans = () => load<Plan[]>('/api/plans/', plansData)
