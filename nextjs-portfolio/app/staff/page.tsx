import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { StaffApp } from '@/app/components/wallet/StaffApp'
import { STAFF_COOKIE } from '@/lib/wallet-server'

export const metadata: Metadata = { title: 'Staff', robots: { index: false, follow: false } }

export default async function StaffPage() {
  // Django checks the token on every request; this only picks the first screen.
  const signedIn = (await cookies()).has(STAFF_COOKIE)
  return <StaffApp signedIn={signedIn} />
}
