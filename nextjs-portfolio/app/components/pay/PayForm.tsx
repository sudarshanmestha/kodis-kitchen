'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { isMobile, rupees, spacedPhone } from '@/lib/format'
import { openCheckout, type Order } from '@/lib/razorpay'
import type { Plan } from '@/lib/types'
import { requestJson } from '@/lib/wallet-client'
import { BirthdayFields, pinFrom, TextField } from '../panel/fields'
import { button, note as noteBox, panel, panelTitle, row, textLink } from '../panel/styles'

const START = {
  step: 'number' as 'number' | 'signup' | 'pay',
  /** True when the number already has an account. */
  known: false,
  phone: '',
  name: '',
  birthday: { day: '', month: '' },
}
const NO_ERRORS = { phone: '', name: '', birthday: '' }

/** Asks for the number, then a new customer's details, then opens Razorpay. */
export function PayForm({ plan, failed }: { plan: Plan; failed: boolean }) {
  const [form, setForm] = useState(START)
  const [errors, setErrors] = useState(NO_ERRORS)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(
    failed ? 'Your payment did not go through. You can try again.' : '',
  )
  const { step, known, phone, name, birthday } = form

  function change(changes: Partial<typeof START>) {
    setForm({ ...form, ...changes })
    setErrors(NO_ERRORS)
  }

  /** Changes the step and moves the reader to its heading. */
  function go(changes: Partial<typeof START>) {
    flushSync(() => {
      change(changes)
      setNote('')
    })
    document.getElementById('pay-title')?.focus()
  }

  function refuse(found: Partial<typeof NO_ERRORS>, id: string) {
    setErrors({ ...NO_ERRORS, ...found })
    document.getElementById(id)?.focus()
  }

  async function checkNumber(event: FormEvent) {
    event.preventDefault()
    if (!isMobile(phone)) return refuse({ phone: 'Enter a 10-digit WhatsApp number.' }, 'pay-phone')
    setBusy(true)
    try {
      const { known } = await requestJson<{ known: boolean }>('/api/pay/check', { phone })
      go({ known, step: known ? 'pay' : 'signup' })
    } catch (error) {
      refuse({ phone: (error as Error).message }, 'pay-phone')
    } finally {
      setBusy(false)
    }
  }

  function signUp(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return refuse({ name: 'Enter your name.' }, 'pay-name')
    if (!pinFrom(birthday)) {
      return refuse({ birthday: 'Enter the day and month of your birthday.' }, 'pay-day')
    }
    go({ step: 'pay' })
  }

  async function pay() {
    setNote('')
    setBusy(true)
    try {
      const order = await requestJson<Order>('/api/pay/order', {
        phone,
        plan: plan.id,
        ...(!known && { name, day: Number(birthday.day), month: Number(birthday.month) }),
      })
      await openCheckout(order, { name: known ? undefined : name, phone, plan })
      setNote(
        'You closed the payment window. If money left your account, do not pay again. Please ask our staff.',
      )
    } catch (error) {
      setNote((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const title = { number: 'Your number', signup: 'Sign up', pay: 'Your details' }[step]
  const otherNumber = (
    <button type="button" disabled={busy} onClick={() => go(START)} className={button.pale}>
      Use another number
    </button>
  )

  return (
    <section className={`flex flex-col gap-3.5 bg-white ${panel}`}>
      <h2 id="pay-title" tabIndex={-1} className={`outline-none ${panelTitle}`}>
        {title}
      </h2>

      {step === 'number' && (
        <>
          <form onSubmit={checkNumber} noValidate className="flex flex-col gap-3.5">
            <TextField
              id="pay-phone"
              label="WhatsApp number"
              hint="Your balance is saved to this number."
              error={errors.phone}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={16}
              value={phone}
              onChange={(event) => change({ phone: event.target.value })}
            />
            <button type="submit" disabled={busy} className={button.green}>
              {busy ? 'Checking...' : 'Continue'}
            </button>
          </form>
          <Link href="/login" className={textLink}>
            Log in to see your balance
          </Link>
        </>
      )}

      {step === 'signup' && (
        <>
          <p>
            <strong>{spacedPhone(phone)}</strong> is new here. Fill in your details to create your
            account.
          </p>
          <form onSubmit={signUp} noValidate className="flex flex-col gap-3.5">
            <TextField
              id="pay-name"
              label="Your name"
              error={errors.name}
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(event) => change({ name: event.target.value })}
            />
            <BirthdayFields
              id="pay"
              own
              value={birthday}
              error={errors.birthday}
              onChange={(birthday) => change({ birthday })}
            />
            <button type="submit" className={button.green}>
              Continue to payment
            </button>
          </form>
          {otherNumber}
        </>
      )}

      {step === 'pay' && (
        <>
          <dl className="text-[19px]">
            {!known && (
              <div className={row}>
                <dt>Name</dt>
                <dd className="min-w-0 text-right font-bold [overflow-wrap:anywhere]">{name}</dd>
              </div>
            )}
            <div className={row}>
              <dt>WhatsApp number</dt>
              <dd className="text-right font-bold">{spacedPhone(phone)}</dd>
            </div>
          </dl>
          {known && (
            <p className="font-bold">
              This number already has an account. Your plan will be added to it.
            </p>
          )}
          <p className={noteBox}>
            Razorpay opens on this page with <strong>{rupees(plan.price)}</strong> filled in. Pay by
            any method it shows.
          </p>
          <button type="button" disabled={busy} onClick={pay} className={button.green}>
            {busy ? 'Opening Razorpay...' : `Pay ${rupees(plan.price)} with Razorpay`}
          </button>
        </>
      )}

      <p role="status" className="font-bold [overflow-wrap:anywhere]">
        {note}
      </p>
      {step === 'pay' && otherNumber}
    </section>
  )
}
