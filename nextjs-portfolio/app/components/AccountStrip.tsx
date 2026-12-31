import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { rupees } from '@/lib/format'
import { callWallet } from '@/lib/wallet-server'
import type { AccountPage } from '@/lib/wallet-types'

/** The bar on top of the home page: the customer's balance, or a way to log in. */
export function AccountStrip({ token }: { token?: string }) {
  return (
    <div className="flex min-h-[68px] items-center justify-between gap-4 bg-ink px-[5%] py-2.5 text-xl leading-tight text-white phone:text-[17px] phone:leading-tight">
      {token ? (
        // The balance arrives on its own, so a slow answer does not hold back the page.
        <Suspense>
          <Member token={token} />
        </Suspense>
      ) : (
        <Guest />
      )}
    </div>
  )
}

const Guest = () => (
  <>
    <span>Already subscribed? See your balance</span>
    <StripLink href="/login">Log in</StripLink>
  </>
)

async function Member({ token }: { token: string }) {
  const response = await callWallet('account/', { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 401) return <Guest />

  let text: ReactNode = 'See your balance and purchases'
  if (response.ok) {
    const { name, subscription }: AccountPage = await response.json()
    if (!subscription) text = `Hi, ${name}. You have no plan yet`
    else if (!subscription.active) text = `Hi, ${name}. Your plan has ended`
    else {
      text = (
        <>
          Hi, {name}. Your balance:{' '}
          <strong className="whitespace-nowrap font-display text-[26px] text-sun phone:block phone:text-[25px] phone:leading-[1.15]">
            {rupees(subscription.balance)}
          </strong>
        </>
      )
    }
  }
  return (
    <>
      <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
      <StripLink href="/account">My account</StripLink>
    </>
  )
}

const StripLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link
    href={href}
    className="inline-flex min-h-12 flex-none items-center justify-center rounded-3xl bg-sun px-[26px] py-1.5 font-display text-[19px] font-bold text-ink focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky-light phone:px-5 phone:text-[17px]"
  >
    {children}
  </Link>
)
