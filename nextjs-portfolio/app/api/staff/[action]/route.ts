import { cookies } from 'next/headers'
import { callWallet, STAFF_COOKIE } from '@/lib/wallet-server'

const cookieOptions = {
  httpOnly: true,
  // Strict also stops other websites from sending requests as a signed-in staff member.
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const

export async function POST(request: Request, { params }: RouteContext<'/api/staff/[action]'>) {
  const { action } = await params
  const cookieStore = await cookies()

  if (action === 'logout') {
    cookieStore.delete(STAFF_COOKIE)
    return Response.json({})
  }
  if (!['login', 'scan', 'find', 'charge'].includes(action)) {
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

  // The login token stays in a cookie that page scripts cannot read.
  const { token, maxAge } = await response.json()
  cookieStore.set(STAFF_COOKIE, token, { ...cookieOptions, maxAge })
  return Response.json({})
}
