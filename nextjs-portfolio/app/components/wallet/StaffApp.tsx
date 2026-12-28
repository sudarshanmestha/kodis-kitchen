'use client'

import { useCallback, useState, type FormEvent } from 'react'
import { clockTime, dayMonth, rupees } from '@/lib/format'
import { site } from '@/lib/site'
import { requestJson, RequestError } from '@/lib/wallet-client'
import type { PaidBill, ScannedCustomer } from '@/lib/wallet-types'
import { Scanner } from './Scanner'
import { errorBox, field, fieldInput, primaryButton, screen, screenTitle, textButton } from './styles'

type Step =
  | { name: 'login' }
  | { name: 'scan' }
  | { name: 'find' }
  | { name: 'bill'; customer: ScannedCustomer }
  | { name: 'done'; bill: PaidBill }

/** Opens WhatsApp with a ready message to the subscriber; staff press send. */
function whatsAppLink({ name, amount, balance, at, usedBy, notifyPhone }: PaidBill) {
  const message =
    `Hello ${name}, ${rupees(amount)} was used from your ${site.name} plan` +
    `${usedBy && ` by ${usedBy}`} on ${dayMonth(at)} at ${clockTime(at)}. ` +
    `${rupees(balance)} is left. If you did not allow this, please reply to this message.`
  return `https://wa.me/91${notifyPhone}?text=${encodeURIComponent(message)}`
}

export function StaffApp({ signedIn }: { signedIn: boolean }) {
  const [step, setStep] = useState<Step>(signedIn ? { name: 'scan' } : { name: 'login' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const go = useCallback((next: Step) => {
    setError('')
    setStep(next)
  }, [])

  /** Runs a request and moves to the step it returns. Resolves to false if it failed. */
  const run = useCallback(
    async (request: () => Promise<Step>) => {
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
        customer: await requestJson<ScannedCustomer>('/api/staff/scan', { code }),
      })),
    [run],
  )

  const alert = error && (
    <p role="alert" className={errorBox}>
      {error}
    </p>
  )

  if (step.name === 'scan') {
    return (
      <div className="min-h-dvh bg-[#0E1F33] text-white">
        <main className={screen}>
          <h1 className={screenTitle}>Scan customer code</h1>
          <Scanner onCode={onCode} />
          {alert}
          <button
            type="button"
            className="min-h-14 rounded-full border-2 border-white px-5 font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky"
            onClick={() => go({ name: 'find' })}
          >
            No phone? Find by phone number
          </button>
          <button
            type="button"
            className={`mt-auto ${textButton}`}
            onClick={() =>
              run(async () => {
                await requestJson('/api/staff/logout', {})
                return { name: 'login' }
              })
            }
          >
            Sign out
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-ice">
      <main className={screen}>
        {step.name === 'login' && (
          <LoginForm
            busy={busy}
            alert={alert}
            onSubmit={(username, password) =>
              run(async () => {
                await requestJson('/api/staff/login', { username, password })
                return { name: 'scan' }
              })
            }
          />
        )}
        {step.name === 'find' && (
          <FindForm
            busy={busy}
            alert={alert}
            onCancel={() => go({ name: 'scan' })}
            onSubmit={(phone) =>
              run(async () => ({
                name: 'bill',
                customer: await requestJson<ScannedCustomer>('/api/staff/find', { phone }),
              }))
            }
          />
        )}
        {step.name === 'bill' && (
          <BillForm
            customer={step.customer}
            busy={busy}
            alert={alert}
            onCancel={() => go({ name: 'scan' })}
            onSubmit={(amount, usedBy) =>
              run(async () => ({
                name: 'done',
                bill: await requestJson<PaidBill>('/api/staff/charge', {
                  ticket: step.customer.ticket,
                  amount,
                  usedBy,
                }),
              }))
            }
          />
        )}
        {step.name === 'done' && (
          <div role="status" className="my-auto flex flex-col items-center gap-3 text-center">
            <svg viewBox="0 0 100 100" aria-hidden="true" className="w-32">
              <circle cx="50" cy="50" r="50" className="fill-leaf" />
              <path
                d="M28 52l15 15 30-32"
                fill="none"
                stroke="#fff"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h1 className="font-display text-3xl font-bold">{rupees(step.bill.amount)} taken</h1>
            <p>
              {step.bill.usedBy && `Used by ${step.bill.usedBy}. `}
              {step.bill.name} has {rupees(step.bill.balance)} left
            </p>
            {step.bill.notifyPhone && (
              <a
                href={whatsAppLink(step.bill)}
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex min-h-14 items-center rounded-full border-2 border-leaf px-6 font-bold text-leaf-text focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky"
              >
                Tell {step.bill.name} on WhatsApp
              </a>
            )}
            <button
              type="button"
              className={`mt-2 ${primaryButton}`}
              onClick={() => go({ name: 'scan' })}
            >
              Next customer
            </button>
          </div>
        )}
      </main>
    </div>
  )
}

type FormProps = { busy: boolean; alert: React.ReactNode }

function LoginForm({
  busy,
  alert,
  onSubmit,
}: FormProps & { onSubmit: (username: string, password: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSubmit(String(form.get('username')), String(form.get('password')))
  }

  return (
    <form onSubmit={submit} className="my-auto flex flex-col gap-4">
      <h1 className={screenTitle}>Staff sign in</h1>
      <label className={field}>
        Username
        <input
          name="username"
          required
          autoComplete="username"
          autoCapitalize="none"
          className={`${fieldInput} !text-xl`}
        />
      </label>
      <label className={field}>
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={`${fieldInput} !text-xl`}
        />
      </label>
      {alert}
      <button disabled={busy} className={primaryButton}>
        Sign in
      </button>
    </form>
  )
}

function FindForm({
  busy,
  alert,
  onSubmit,
  onCancel,
}: FormProps & { onSubmit: (phone: string) => void; onCancel: () => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(String(new FormData(event.currentTarget).get('phone')))
      }}
      className="flex flex-col gap-4"
    >
      <h1 className={screenTitle}>Find by phone number</h1>
      <label className={field}>
        Customer&apos;s phone number
        <input
          name="phone"
          type="tel"
          autoFocus
          required
          autoComplete="off"
          maxLength={20}
          className={fieldInput}
        />
      </label>
      {alert}
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Finding…' : 'Find customer'}
      </button>
      <button type="button" disabled={busy} onClick={onCancel} className={textButton}>
        Back to scanner
      </button>
    </form>
  )
}

function BillForm({
  customer,
  busy,
  alert,
  onSubmit,
  onCancel,
}: FormProps & {
  customer: ScannedCustomer
  onSubmit: (amount: number, usedBy: string) => void
  onCancel: () => void
}) {
  const [amount, setAmount] = useState('')
  const [otherPerson, setOtherPerson] = useState(false)
  const [usedBy, setUsedBy] = useState('')
  const rows = [
    ['Plan', customer.plan],
    [customer.active ? 'Ends' : 'Ended', dayMonth(customer.endsOn)],
    ['Balance', rupees(customer.balance)],
  ]

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(Number(amount), otherPerson ? usedBy.trim() : '')
      }}
      className="flex flex-col gap-4"
    >
      <h1 className={screenTitle}>Customer found</h1>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-display text-3xl font-bold">{customer.name}</h2>
        <p
          className={`mt-1 inline-block rounded-lg px-3 py-0.5 font-bold ${
            customer.active ? 'bg-leaf text-white' : 'bg-orange text-ink'
          }`}
        >
          {customer.active ? 'Plan active' : 'Plan ended'}
        </p>
        {customer.foundBy === 'phone' && (
          <p className="mt-3">Ask their name. If it is not {customer.name}, tick the box below.</p>
        )}
        <dl className="mt-3">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between border-t border-sky-pale py-2">
              <dt>{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {customer.active && (
        <>
          <label className={field}>
            Bill amount
            <span className="flex font-display text-3xl font-bold">
              ₹
              <input
                autoFocus
                required
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/\D/g, ''))}
                className={fieldInput}
              />
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={otherPerson}
              onChange={(event) => setOtherPerson(event.target.checked)}
              className="h-6 w-6 shrink-0 accent-leaf"
            />
            Someone else is using this plan
          </label>
          {otherPerson && (
            <label className={field}>
              Their name
              <input
                autoFocus
                required
                autoComplete="off"
                maxLength={80}
                value={usedBy}
                onChange={(event) => setUsedBy(event.target.value)}
                className={`${fieldInput} !text-xl`}
              />
            </label>
          )}
          {alert}
          <button disabled={busy || !Number(amount) || (otherPerson && !usedBy.trim())} className={primaryButton}>
            {busy ? 'Confirming…' : 'Confirm bill'}
          </button>
        </>
      )}
      <button type="button" disabled={busy} onClick={onCancel} className={textButton}>
        Cancel
      </button>
    </form>
  )
}
