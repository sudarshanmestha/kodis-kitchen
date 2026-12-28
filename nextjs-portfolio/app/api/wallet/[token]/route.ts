import { callWallet } from '@/lib/wallet-server'

export async function GET(_request: Request, { params }: RouteContext<'/api/wallet/[token]'>) {
  const { token } = await params
  return callWallet(`customers/${encodeURIComponent(token)}/`)
}
