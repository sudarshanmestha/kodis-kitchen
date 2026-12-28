// Server only: passes wallet requests on to Django.

const LOCAL_DJANGO = 'http://127.0.0.1:8000'

export const STAFF_COOKIE = 'kodi_staff'

export async function callWallet(path: string, init: RequestInit = {}): Promise<Response> {
  const base =
    process.env.DJANGO_API_URL?.replace(/\/+$/, '') ||
    (process.env.NODE_ENV === 'development' ? LOCAL_DJANGO : '')
  try {
    if (!base) throw new Error('DJANGO_API_URL is not set')
    const response = await fetch(`${base}/api/wallet/${path}`, {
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
    console.error('Wallet request to Django failed:', error)
    return Response.json({ error: 'Cannot reach the server. Please try again.' }, { status: 503 })
  }
}
