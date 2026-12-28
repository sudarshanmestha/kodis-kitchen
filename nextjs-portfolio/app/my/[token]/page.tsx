import type { Metadata } from 'next'
import { CustomerWallet } from '@/app/components/wallet/CustomerWallet'

export const metadata: Metadata = {
  title: 'My plan',
  // The address is private, so keep it out of search engines and other sites' logs.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function MyPlanPage({ params }: PageProps<'/my/[token]'>) {
  const { token } = await params
  return <CustomerWallet token={token} />
}
