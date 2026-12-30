'use client'

import { useEffect, useState } from 'react'
import { clockTime, dayMonth, rupees } from '@/lib/format'
import { requestJson, RequestError } from '@/lib/wallet-client'
import type { CustomerPage } from '@/lib/wallet-types'
import { QrCode } from './QrCode'
import { errorBox, screen, screenTitle } from './styles'

const REFRESH_MS = 3000
const CODE_SECONDS = 30

export function CustomerWallet({ token }: { token: string }) {
  const [page, setPage] = useState<CustomerPage | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    async function refresh() {
      clearTimeout(timer)
      try {
        const latest = await requestJson<CustomerPage>(`/api/wallet/${encodeURIComponent(token)}`)
        if (stopped) return
        setPage(latest)
        setError('')
      } catch (caught) {
        if (stopped) return
        const { message, status } = caught as RequestError
        setError(message)
        if (status === 404) {
          setPage(null)
          return
        }
      }
      clearTimeout(timer)
      // A hidden page stops here and starts again from onVisible.
      if (!document.hidden) timer = setTimeout(refresh, REFRESH_MS)
    }

    const onVisible = () => {
      if (!document.hidden) refresh()
    }
    refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [token])

  const plan = page?.subscription
  const lastBill = page?.recentBills[0]
  return (
    <div className="min-h-dvh bg-ice">
      <main className={screen}>
        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}
        {!page && !error && <p>Loading your plan…</p>}
        {page && <h1 className={screenTitle}>Hello, {page.name}</h1>}
        {page && !plan && <p>You have no plan yet. Please ask our staff to add one.</p>}
        {page && plan && (
          <>
            <section className="rounded-2xl bg-sun px-5 py-5 text-center" aria-live="polite">
              <p className="font-display text-6xl font-bold leading-tight">{rupees(plan.balance)}</p>
              <p className="font-bold">
                {plan.active ? 'left to spend on anything' : 'was left when your plan ended'}
              </p>
            </section>
            {plan.active ? (
              // While offline the code goes out of date, so it is hidden.
              !error && (
                <section className="rounded-2xl bg-white p-4 text-center">
                  <QrCode text={page.code} className="mx-auto w-full max-w-72" />
                  <div className="mx-auto h-2 max-w-64 overflow-hidden rounded-full bg-sky-pale">
                    <div
                      className="h-full bg-sky transition-[width] duration-[3000ms] ease-linear"
                      style={{ width: `${(page.codeSecondsLeft / CODE_SECONDS) * 100}%` }}
                    />
                  </div>
                  <p className="mt-2 text-base">New code every {CODE_SECONDS} seconds</p>
                </section>
              )
            ) : (
              <p className={errorBox}>Your plan has ended. Ask our staff to renew it.</p>
            )}
            {lastBill?.today && (
              <p
                role="status"
                className={`rounded-xl px-4 py-3 text-center font-bold ${
                  lastBill.usedBy ? 'bg-orange text-ink' : 'bg-leaf text-white'
                }`}
              >
                {rupees(lastBill.amount)} used today
                {lastBill.usedBy && ` by ${lastBill.usedBy}`}, {clockTime(lastBill.at)}
              </p>
            )}
            <p className="text-center text-base">
              {plan.plan} plan, {plan.active ? 'ends' : 'ended'} {dayMonth(plan.endsOn)}
              {plan.useBy && (
                <strong className="block">
                  Buy something by {dayMonth(plan.useBy)} to keep your plan open
                </strong>
              )}
            </p>
            {page.recentBills.length > 0 && (
              <section className="rounded-2xl bg-white p-5">
                <h2 className="font-display text-xl font-bold">Recent bills</h2>
                <ul className="mt-2">
                  {page.recentBills.map((bill) => (
                    <li
                      key={bill.id}
                      className="flex justify-between gap-4 border-t border-sky-pale py-2"
                    >
                      <span>
                        {bill.today ? 'Today' : dayMonth(bill.at)}, {clockTime(bill.at)}
                        {bill.usedBy && <strong className="block">Used by {bill.usedBy}</strong>}
                      </span>
                      <strong>{rupees(bill.amount)}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
