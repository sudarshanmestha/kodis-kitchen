import { cookies } from 'next/headers'
import { callWallet, STAFF_COOKIE, tokenCookie } from '@/lib/wallet-server'

const ACTIONS = [
  'login', 'scan', 'find', 'charge', 'cancel', 'customer', 'pin', 'birthdays', 'wished',
] // prettier-ignore

export async function POST(request: Request, { params }: RouteContext<'/api/staff/[action]'>) {
  const { action } = await params
  const cookieStore = await cookies()

  if (action === 'logout') {
    cookieStore.delete(STAFF_COOKIE)
    return Response.json({})
  }
  if (!ACTIONS.includes(action)) {
    return Response.json({ error: 'Not found.' }, { status: 404 })
  }

  const response = await callWallet(`staff/${action}/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cookieStore.get(STAFF_COOKIE)?.value ?? ''}`,
    },
    body: await request.text(),
  })
  if (action !== 'login' || !response.ok) return response

  const { token, maxAge } = await response.json()
  // Strict also stops other websites from sending requests as a signed-in staff member.
  cookieStore.set(STAFF_COOKIE, token, { ...tokenCookie, sameSite: 'strict', maxAge })
  return Response.json({})
}
