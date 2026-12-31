import { cookies } from 'next/headers'
import { callWallet, CUSTOMER_COOKIE, REMEMBERED_COOKIE, tokenCookie } from '@/lib/wallet-server'

// Lax, so the page also opens signed in from a link in a message.
const longCookie = { ...tokenCookie, sameSite: 'lax', maxAge: 400 * 24 * 60 * 60 } as const

export async function POST(request: Request, { params }: RouteContext<'/api/account/[action]'>) {
  const { action } = await params
  const cookieStore = await cookies()

  /** Moves the login between the two cookies. */
  function move(from: string, to: string) {
    const token = cookieStore.get(from)?.value
    if (token) cookieStore.set(to, token, longCookie)
    if (from !== to) cookieStore.delete(from)
    return Response.json({})
  }

  switch (action) {
    case 'renew':
      return move(CUSTOMER_COOKIE, CUSTOMER_COOKIE)
    case 'logout':
      return move(CUSTOMER_COOKIE, REMEMBERED_COOKIE)
    case 'continue':
      return move(REMEMBERED_COOKIE, CUSTOMER_COOKIE)
    case 'forget':
      cookieStore.delete(REMEMBERED_COOKIE)
      return Response.json({})
    case 'login':
      break
    default:
      return Response.json({ error: 'Not found.' }, { status: 404 })
  }

  const response = await callWallet('account/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  })
  if (!response.ok) return response

  const { token } = await response.json()
  cookieStore.set(CUSTOMER_COOKIE, token, longCookie)
  cookieStore.delete(REMEMBERED_COOKIE)
  return Response.json({})
}
