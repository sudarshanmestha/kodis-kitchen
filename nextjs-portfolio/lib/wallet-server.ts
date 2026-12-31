// Server only: passes wallet and payment requests on to Django.

const LOCAL_DJANGO = 'http://127.0.0.1:8000'

export const STAFF_COOKIE = 'kodi_staff'
export const CUSTOMER_COOKIE = 'kodi_customer'
/** Holds the login after "Log out", so this phone does not ask for the PIN again. */
export const REMEMBERED_COOKIE = 'kodi_remembered'

/** Login tokens stay in cookies that page scripts cannot read. */
export const tokenCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const

export const callWallet = (path: string, init?: RequestInit) => callDjango(`wallet/${path}`, init)

export async function callDjango(path: string, init: RequestInit = {}): Promise<Response> {
  const base =
    process.env.DJANGO_API_URL?.replace(/\/+$/, '') ||
    (process.env.NODE_ENV === 'development' ? LOCAL_DJANGO : '')
  try {
    if (!base) throw new Error('DJANGO_API_URL is not set')
    const response = await fetch(`${base}/api/${path}`, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    return Response.json(await response.json(), {
      status: response.status,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    // The path can hold a customer's private token, so it is not logged.
    console.error('Request to Django failed:', error)
    return Response.json({ error: 'Cannot reach the server. Please try again.' }, { status: 503 })
  }
}
