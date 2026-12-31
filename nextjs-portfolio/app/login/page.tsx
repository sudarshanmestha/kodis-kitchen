import type { Metadata } from 'next'
import Image from 'next/image'
import { LoginForm } from '@/app/components/account/LoginForm'
import { PanelPage, pageTitle } from '@/app/components/panel/PanelPage'

export const metadata: Metadata = { title: 'Log in' }

export default function LoginPage() {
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
