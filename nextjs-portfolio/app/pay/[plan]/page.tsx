import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PayForm } from '@/app/components/pay/PayForm'
import { PayResult } from '@/app/components/pay/PayResult'
import { PanelPage, pageTitle } from '@/app/components/panel/PanelPage'
import { panel, panelTitle, row } from '@/app/components/panel/styles'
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
    <PanelPage>
      <h1 className={pageTitle}>Payment</h1>
      <main className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start gap-7 text-ink [@media(max-width:900px)]:grid-cols-1 [@media(max-width:900px)]:gap-4">
        <section className={`bg-sun ${panel}`}>
          <h2 className={`mb-3.5 ${panelTitle}`}>{plan.name} plan</h2>
          <dl className="text-[19px]">
            {details.map(([label, value]) => (
              <div key={label} className={row}>
                <dt>{label}</dt>
                <dd className="text-right font-bold">{value}</dd>
              </div>
            ))}
            <div className={row}>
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
        {result === 'added' || result === 'paid' || result === 'unconfirmed' ? (
          <PayResult result={result} paymentId={String(payment ?? '')} />
        ) : (
          <PayForm plan={plan} failed={result === 'failed'} />
        )}
      </main>
    </PanelPage>
  )
}
