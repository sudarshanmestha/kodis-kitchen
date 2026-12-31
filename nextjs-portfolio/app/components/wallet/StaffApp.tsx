'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { rupees } from '@/lib/format'
import { requestJson, RequestError } from '@/lib/wallet-client'
import type { Birthdays, FoundCustomer, PaidBill, SavedPin } from '@/lib/wallet-types'
import { PanelPage } from '../panel/PanelPage'
import { button, note, textLink } from '../panel/styles'
import { Scanner } from './Scanner'
import {
  BillForm,
  BillTaken,
  BirthdayList,
  CheckBill,
  FindForm,
  LoginForm,
  PinForm,
  SendPin,
  type Draft,
} from './StaffSteps'

type Step =
  | { name: 'login' }
  | { name: 'find' }
  | { name: 'scan' }
  | { name: 'bill'; customer: FoundCustomer; draft?: Draft }
  | { name: 'check'; customer: FoundCustomer; draft: Draft }
  | { name: 'done'; bill: PaidBill; cancelled: boolean }
  /** `customer` is null for a new customer. */
  | { name: 'pin'; phone: string; customer: FoundCustomer | null }
  | { name: 'sms'; saved: SavedPin }
  | { name: 'birthdays' }

function titleOf(step: Step) {
  switch (step.name) {
    case 'login':
      return 'Staff sign in'
    case 'find':
      return 'Find customer'
    case 'scan':
      return 'Scan QR'
    case 'bill':
      return 'Take a bill'
    case 'check':
      return 'Check the bill'
    case 'done':
      return step.cancelled ? 'Bill cancelled' : 'Bill taken'
    case 'pin':
      return step.customer ? 'Set PIN' : 'New customer'
    case 'sms':
      return 'PIN saved'
    case 'birthdays':
      return 'Birthdays'
  }
}

export function StaffApp({ signedIn }: { signedIn: boolean }) {
  const [step, setStep] = useState<Step>(signedIn ? { name: 'find' } : { name: 'login' })
  const [birthdays, setBirthdays] = useState<Birthdays | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const title = titleOf(step)

  const go = useCallback((next: Step) => {
    setError('')
    setStep(next)
  }, [])

  /** Runs a request and moves to the step it returns. Resolves to false if it failed. */
  const run = useCallback(
    async (request: () => Promise<Step>) => {
      setError('')
      setBusy(true)
      try {
        go(await request())
        return true
      } catch (caught) {
        const { message, status } = caught as RequestError
        if (status === 401) setStep({ name: 'login' })
        setError(message)
        return false
      } finally {
        setBusy(false)
      }
    },
    [go],
  )

  const onCode = useCallback(
    (code: string) =>
      run(async () => ({
        name: 'bill',
        customer: await requestJson<FoundCustomer>('/api/staff/scan', { code }),
      })),
    [run],
  )

  // A new step starts at the top, with its heading read out.
  const firstTitle = useRef(title)
  useEffect(() => {
    if (title === firstTitle.current) return
    firstTitle.current = ''
    scrollTo({ top: 0, behavior: 'instant' })
    titleRef.current?.focus({ preventScroll: true })
  }, [title])

  useEffect(() => {
    if (step.name !== 'find') return
    let stopped = false
    // Only for the button's count, so a failure is not shown here.
    requestJson<Birthdays>('/api/staff/birthdays', {}).then(
      (latest) => !stopped && setBirthdays(latest),
      () => {},
    )
    return () => {
      stopped = true
    }
  }, [step.name])

  const find = (phone: string) =>
    run(async () => {
      try {
        const customer = await requestJson<FoundCustomer>('/api/staff/find', { phone })
        return { name: 'bill', customer }
      } catch (caught) {
        if ((caught as RequestError).status !== 404) throw caught
        return { name: 'pin', phone, customer: null }
      }
    })

  const toWish = birthdays?.today.filter(({ wished }) => !wished).length
  const restart = () => go({ name: 'find' })
  const alert = error && (
    <p role="alert" className={`font-bold text-[#B3261E] ${note}`}>
      {error}
    </p>
  )

  return (
    <PanelPage left={<span className="font-bold">Staff</span>}>
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="font-display text-[44px] font-bold leading-none tracking-[-0.02em] outline-none"
      >
        {title}
      </h1>
      <main className="flex w-full max-w-[560px] flex-col gap-4">
        {step.name === 'login' && (
          <LoginForm
            busy={busy}
            alert={alert}
            onSubmit={(username, password) =>
              run(async () => {
                await requestJson('/api/staff/login', { username, password })
                return { name: 'find' }
              })
            }
          />
        )}

        {step.name === 'find' && (
          <>
            <button
              type="button"
              disabled={busy}
              className={`${button.yellow} !min-h-[84px]`}
              onClick={() => go({ name: 'scan' })}
            >
              Scan customer&apos;s QR
            </button>
            <FindForm busy={busy} alert={alert} onSubmit={find} />
            <button
              type="button"
              disabled={busy}
              className={button.white}
              onClick={() =>
                run(async () => {
                  setBirthdays(await requestJson<Birthdays>('/api/staff/birthdays', {}))
                  return { name: 'birthdays' }
                })
              }
            >
              {toWish ? `Birthdays today: ${toWish} to wish` : 'Birthdays'}
            </button>
            <button
              type="button"
              className={textLink}
              onClick={() =>
                run(async () => {
                  await requestJson('/api/staff/logout', {})
                  return { name: 'login' }
                })
              }
            >
              Sign out
            </button>
          </>
        )}

        {step.name === 'scan' && (
          <>
            <Scanner onCode={onCode} />
            {alert}
            <button type="button" disabled={busy} onClick={restart} className={button.pale}>
              Type the number instead
            </button>
          </>
        )}

        {step.name === 'bill' && (
          <BillForm
            customer={step.customer}
            draft={step.draft}
            busy={busy}
            alert={alert}
            onReview={(draft) => go({ name: 'check', customer: step.customer, draft })}
            onPin={() => {
              const { customer } = step
              if (!customer.hasPin) return go({ name: 'pin', phone: customer.phone, customer })
              run(async () => ({
                name: 'sms',
                saved: await requestJson<SavedPin>('/api/staff/pin', { phone: customer.phone }),
              }))
            }}
          />
        )}

        {step.name === 'check' && (
          <CheckBill
            customer={step.customer}
            draft={step.draft}
            busy={busy}
            alert={alert}
            onBack={() => go({ ...step, name: 'bill' })}
            onTake={() =>
              run(async () => ({
                name: 'done',
                cancelled: false,
                bill: await requestJson<PaidBill>('/api/staff/charge', {
                  ...step.draft,
                  ticket: step.customer.ticket,
                  birthdayDiscount: step.customer.birthdayDiscount,
                }),
              }))
            }
          />
        )}

        {step.name === 'done' && (
          <BillTaken
            bill={step.bill}
            cancelled={step.cancelled}
            busy={busy}
            alert={alert}
            onNext={restart}
            onCancel={() => {
              const { bill } = step
              if (!confirm(`Cancel this bill of ${rupees(bill.amount)}?`)) return
              run(async () => {
                const { balance } = await requestJson<{ balance: number }>('/api/staff/cancel', {
                  id: bill.id,
                })
                return { name: 'done', cancelled: true, bill: { ...bill, balance } }
              })
            }}
          />
        )}

        {step.name === 'pin' && (
          <PinForm
            phone={step.phone}
            customerName={step.customer?.name}
            busy={busy}
            alert={alert}
            onSubmit={(details) =>
              run(async () => ({
                name: 'sms',
                saved: await requestJson<SavedPin>('/api/staff/customer', {
                  phone: step.phone,
                  ...details,
                }),
              }))
            }
          />
        )}

        {step.name === 'sms' && <SendPin saved={step.saved} onNext={restart} />}

        {step.name === 'birthdays' && birthdays && (
          <BirthdayList
            birthdays={birthdays}
            busy={busy}
            alert={alert}
            onWished={(id) =>
              run(async () => {
                await requestJson('/api/staff/wished', { id })
                const today = birthdays.today.map((person) =>
                  person.id === id ? { ...person, wished: true } : person,
                )
                setBirthdays({ ...birthdays, today })
                return step
              })
            }
          />
        )}

        {['bill', 'check', 'pin', 'birthdays'].includes(step.name) && (
          <button type="button" disabled={busy} onClick={restart} className={textLink}>
            Find another customer
          </button>
        )}
      </main>
    </PanelPage>
  )
}
