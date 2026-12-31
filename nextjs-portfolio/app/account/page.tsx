import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { KeepLoggedIn } from '@/app/components/account/KeepLoggedIn'
import { LogoutButton } from '@/app/components/account/LogoutButton'
import { PayQr } from '@/app/components/account/PayQr'
import { headerLink, PanelPage, pageTitle } from '@/app/components/panel/PanelPage'
import { button, panel, panelTitle } from '@/app/components/panel/styles'
import { getPlans } from '@/lib/api'
import { dayMonth, fullDate, rupees } from '@/lib/format'
import type { Plan } from '@/lib/types'
import { callWallet, CUSTOMER_COOKIE } from '@/lib/wallet-server'
import type { AccountPage, AccountPlan, HistoryRow } from '@/lib/wallet-types'

export const metadata: Metadata = { title: 'My balance', robots: { index: false } }

const headerLinks = (
  <div className="flex flex-wrap gap-x-6">
    <Link href="/" className={headerLink}>
      Home
    </Link>
    <LogoutButton />
  </div>
)

export default async function MyAccountPage() {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value
  if (!token) redirect('/login')
  const response = await callWallet('account/', { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 401) redirect('/login')

  if (!response.ok) {
    return (
      <PanelPage left={headerLinks}>
        <main className={`bg-white text-ink ${panel}`}>
          <p role="alert">{(await response.json()).error}</p>
        </main>
      </PanelPage>
    )
  }

  const { name, phone, subscription, history }: AccountPage = await response.json()
  return (
    <PanelPage left={headerLinks}>
      <KeepLoggedIn />
      <h1 className={pageTitle}>Hi, {name}</h1>
      <main className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-7 text-ink [@media(max-width:900px)]:grid-cols-1 [@media(max-width:900px)]:gap-4">
        <div className="flex flex-col gap-7 [@media(max-width:900px)]:gap-4">
          <Balance plan={subscription} />
          {subscription?.active && <PayQr phone={phone} shownBalance={subscription.balance} />}
          {subscription?.useBy && (
            <section className={`bg-white ${panel}`}>
              <h2 className={panelTitle}>Eat with us by {dayMonth(subscription.useBy)}</h2>
              <p className="mt-2 text-xl">
                If 30 days pass without a purchase, your plan closes and the balance is cancelled.
              </p>
            </section>
          )}
          <Subscribe plans={await getPlans()} current={subscription} />
        </div>
        <section className={`bg-white ${panel}`}>
          <h2 className={panelTitle}>Purchases</h2>
          <ul className="mt-3.5 text-[19px]">
            {history.map((item) => (
              <HistoryItem key={item.id} item={item} />
            ))}
          </ul>
        </section>
      </main>
    </PanelPage>
  )
}

function Balance({ plan }: { plan: AccountPlan | null }) {
  if (!plan) {
    return (
      <section className={`bg-sun ${panel}`}>
        <h2 className={panelTitle}>You have no plan yet</h2>
        <p className="mt-2 text-xl">
          Paid already? Your balance shows here once our staff confirm your payment.
        </p>
      </section>
    )
  }
  if (!plan.active) {
    return (
      <section className={`bg-sun ${panel}`}>
        <h2 className={panelTitle}>Your plan has ended</h2>
        <p className="mt-2 text-xl">
          It ended on {fullDate(plan.endsOn)}
          {plan.balance > 0 && ` with ${rupees(plan.balance)} left`}.
        </p>
      </section>
    )
  }

  return (
    <section className={`bg-sun ${panel}`}>
      <h2 className={panelTitle}>Your balance</h2>
      <p className="mb-3.5 mt-1.5 font-display text-[112px] font-bold leading-none tracking-[-0.03em] phone:text-[72px] phone:leading-none">
        {rupees(plan.balance)}
      </p>
      <div
        role="img"
        aria-label={`${rupees(plan.balance)} left of ${rupees(plan.total)}`}
        className="h-[18px] overflow-hidden rounded-[9px] bg-white"
      >
        <div
          className="h-full bg-navy"
          style={{ width: `${plan.total && (plan.balance / plan.total) * 100}%` }}
        />
      </div>
      <p className="mt-2.5 text-xl">
        You have spent {rupees(plan.total - plan.balance)} of {rupees(plan.total)}. Use the rest on
        anything on our menu until{' '}
        <strong className="whitespace-nowrap">{fullDate(plan.endsOn)}</strong>.
      </p>
    </section>
  )
}

function Subscribe({ plans, current }: { plans: Plan[]; current: AccountPlan | null }) {
  const days = Math.min(...plans.map((plan) => plan.days))
  return (
    <section className={`bg-leaf text-white ${panel}`}>
      <h2 className={panelTitle}>{current?.active ? 'Need more?' : 'Subscribe'}</h2>
      <p className="mb-[18px] mt-2 text-xl">
        {current?.active
          ? `Subscribe again before ${dayMonth(current.endsOn)}. Your balance moves to the new plan with ${days} more days.`
          : 'Choose a plan to start spending.'}
      </p>
      <div className="flex flex-col gap-3">
        {plans.map(({ id, price, coupon }) => (
          <Link key={id} href={`/pay/${id}`} className={button.yellow}>
            Pay {rupees(price)}, get {rupees(price + coupon)}
          </Link>
        ))}
      </div>
    </section>
  )
}

function HistoryItem({ item }: { item: HistoryRow }) {
  const isPlan = item.type === 'plan'
  const cancelled = !isPlan && item.cancelled
  let detail: string
  if (isPlan) detail = `${item.plan} plan${item.paid ? `, paid ${rupees(item.paid)}` : ''}`
  else if (item.cancelled) detail = 'Cancelled, money returned to your balance'
  else detail = `Balance after: ${rupees(item.balanceAfter)}`

  return (
    <li className="flex items-baseline justify-between gap-4 border-t border-ink/20 py-3.5">
      <span>
        {fullDate(item.on)}
        <span className="block text-[#3D5877]">{detail}</span>
        {!isPlan && item.discount > 0 && !item.cancelled && (
          <span className="block text-[#3D5877]">Birthday discount: {rupees(item.discount)}</span>
        )}
        {!isPlan && item.usedBy && (
          <span className="block text-[#3D5877]">Used by {item.usedBy}</span>
        )}
      </span>
      <strong
        className={`whitespace-nowrap font-display text-[22px] ${isPlan ? 'text-leaf' : ''} ${
          cancelled ? 'text-[#3D5877] line-through' : ''
        }`}
      >
        {isPlan && '+ '}
        {rupees(item.amount)}
      </strong>
    </li>
  )
}
