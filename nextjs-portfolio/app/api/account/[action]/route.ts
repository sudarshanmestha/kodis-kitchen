import { cookies } from 'next/headers'
import { callWallet, CUSTOMER_COOKIE, tokenCookie } from '@/lib/wallet-server'

export async function POST(request: Request, { params }: RouteContext<'/api/account/[action]'>) {
  const { action } = await params
  const cookieStore = await cookies()

  if (action === 'logout') {
    cookieStore.delete(CUSTOMER_COOKIE)
    return Response.json({})
  }
  if (action !== 'login') return Response.json({ error: 'Not found.' }, { status: 404 })

  const response = await callWallet('account/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  })
  if (!response.ok) return response

  const { token, maxAge } = await response.json()
  // Lax, so the page also opens signed in from a link in a message.
  cookieStore.set(CUSTOMER_COOKIE, token, { ...tokenCookie, sameSite: 'lax', maxAge })
  return Response.json({})
}
