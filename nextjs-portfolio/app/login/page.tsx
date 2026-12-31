import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/app/components/account/LoginForm'
import { PanelPage, pageTitle } from '@/app/components/panel/PanelPage'
import { callWallet, CUSTOMER_COOKIE } from '@/lib/wallet-server'

export const metadata: Metadata = { title: 'Log in' }

export default async function LoginPage() {
  // Still logged in from last time: no need to type the PIN again. Django checks the token,
  // because sending an expired one to /account would come straight back here.
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value
  if (token) {
    const { ok } = await callWallet('account/', { headers: { Authorization: `Bearer ${token}` } })
    if (ok) redirect('/account')
  }

  return (
    <PanelPage>
      <main className="grid grid-cols-2 items-center gap-14 [@media(max-width:900px)]:grid-cols-1 [@media(max-width:900px)]:gap-4">
        <div className="flex items-center gap-12 phone:justify-between phone:gap-3">
          <div className="min-w-0">
            <h1 className={pageTitle}>Log in</h1>
            <p className="mt-[18px] max-w-[20em] text-[22px] phone:text-lg phone:leading-[1.4]">
              See your balance, your purchases and when your plan ends.
            </p>
          </div>
          <Image
            src="/images/tiffin.svg"
            alt=""
            width={420}
            height={620}
            unoptimized
            className="h-auto w-[250px] flex-none phone:w-[92px]"
          />
        </div>
        <LoginForm />
      </main>
    </PanelPage>
  )
}
