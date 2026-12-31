import { callDjango } from '@/lib/wallet-server'

export async function POST(request: Request, { params }: RouteContext<'/api/pay/[action]'>) {
  const { action } = await params
  if (!['check', 'order', 'verify'].includes(action)) {
    return Response.json({ error: 'Not found.' }, { status: 404 })
  }
  return callDjango(`payments/${action}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  })
}
