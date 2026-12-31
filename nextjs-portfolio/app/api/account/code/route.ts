import { cookies } from 'next/headers'
import { callWallet, CUSTOMER_COOKIE } from '@/lib/wallet-server'

export async function GET() {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value ?? ''
  return callWallet('account/code/', { headers: { Authorization: `Bearer ${token}` } })
}
