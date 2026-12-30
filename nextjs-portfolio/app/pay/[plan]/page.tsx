import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Logo } from '@/app/components/Logo'
import { PayForm } from '@/app/components/pay/PayForm'
import { PayResult } from '@/app/components/pay/PayResult'
import { getPlans } from '@/lib/api'
import { rupees } from '@/lib/format'

export const metadata: Metadata = { title: 'Payment', robots: { index: false } }

export default async function PayPage({ params, searchParams }: PageProps<'/pay/[plan]'>) {
  const { plan: id } = await params
  const { result, payment } = await searchParams
  const plan = (await getPlans()).find((option) => option.id === id)
  if (!plan) notFound()

  const details = [
    ['Valid for', `${plan.days} days`],
    ['Extra coupon', rupees(plan.coupon)],
    ['You can spend', rupees(plan.price + plan.coupon)],
  ]

  return (
    <div className="navy-page flex min-h-screen flex-col gap-9 bg-navy px-[5%] pb-[72px] pt-10 leading-[1.4] text-white phone:gap-5 phone:px-[5vw] phone:pb-10 phone:pt-3">
      <header className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-xl font-bold underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky-light phone:text-base"
        >
          Back to Kodi&apos;s Kitchen
        </Link>
        <Logo onDark className="w-[220px] flex-none phone:w-[27vw]" />
      </header>
      <h1 className="font-display text-[88px] font-bold leading-none tracking-[-0.02em] phone:text-[44px]">
        Payment
      </h1>
      <main className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start gap-7 text-ink [@media(max-width:900px)]:grid-cols-1 [@media(max-width:900px)]:gap-4">
        <section className="rounded-[22px] bg-sun px-[34px] py-[30px] phone:rounded-[18px] phone:p-5">
          <h2 className="mb-3.5 font-display text-[30px] font-bold leading-[1.15] phone:text-[23px]">
            {plan.name} plan
          </h2>
          <dl className="text-[19px]">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-t border-ink/20 py-3.5">
                <dt>{label}</dt>
                <dd className="text-right font-bold">{value}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t border-ink/20 py-3.5">
              <dt>You pay now</dt>
              <dd className="text-right font-display text-[32px] font-bold leading-[1.1]">
                {rupees(plan.price)}
              </dd>
            </div>
          </dl>
          <p className="mt-2">
            Non-refundable. Use your plan at least once every 30 days, or it will close and your
            balance will be cancelled.
          </p>
        </section>
        {result === 'paid' || result === 'unconfirmed' ? (
          <PayResult result={result} paymentId={String(payment ?? '')} />
        ) : (
          <PayForm plan={plan} failed={result === 'failed'} />
        )}
      </main>
    </div>
  )
}
