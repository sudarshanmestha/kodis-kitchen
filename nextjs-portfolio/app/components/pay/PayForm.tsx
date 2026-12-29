'use client'

import { useState, type ComponentProps, type FormEvent } from 'react'
import { rupees } from '@/lib/format'
import { openCheckout, type Order } from '@/lib/razorpay'
import type { Plan } from '@/lib/types'
import { requestJson } from '@/lib/wallet-client'

const MOBILE = /^(\+?91|0)?[6-9]\d{9}$/

export function PayForm({ plan }: { plan: Plan }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState({ name: '', phone: '' })
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState(false)
  const [note, setNote] = useState('')

  async function pay(event: FormEvent) {
    event.preventDefault()
    const found = {
      name: name.trim() ? '' : 'Enter your name.',
      phone: MOBILE.test(phone.replace(/[\s-]/g, '')) ? '' : 'Enter a 10-digit mobile number.',
    }
    setErrors(found)
    setNote('')
    if (found.name || found.phone) {
      document.getElementById(found.name ? 'pay-name' : 'pay-phone')?.focus()
      return
    }

    setBusy(true)
    try {
      const order = await requestJson<Order>('/api/pay/order', { name, phone, plan: plan.id })
      const payment = await openCheckout(order, { name, phone, description: `${plan.name} plan` })
      if (!payment) {
        setNote('You closed the payment window. If money left your account, do not pay again. Please ask our staff.')
        return
      }
      setFinished(true)
      setNote('Checking your payment...')
      try {
        await requestJson('/api/pay/verify', payment)
        setNote('Payment received. Your plan begins once our staff confirm your payment.')
      } catch {
        setNote(
          `We could not confirm your payment here. Do not pay again. Show our staff this payment ID: ${payment.razorpay_payment_id}`,
        )
      }
    } catch (error) {
      setNote((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={pay}
      noValidate
      className="flex flex-col gap-3.5 rounded-[22px] bg-white px-[34px] py-[30px] phone:rounded-[18px] phone:p-5"
    >
      <h2 className="font-display text-[30px] font-bold leading-[1.15] phone:text-[23px]">
        Your details
      </h2>
      <Field
        id="pay-name"
        label="Your name"
        error={errors.name}
        autoComplete="name"
        maxLength={80}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setErrors({ ...errors, name: '' })
        }}
      />
      <Field
        id="pay-phone"
        label="WhatsApp number"
        error={errors.phone}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value)
          setErrors({ ...errors, phone: '' })
        }}
      />
      {!finished && (
        <>
          <p className="rounded-[14px] bg-ice px-4 py-3">
            Razorpay opens on this page with <strong>{rupees(plan.price)}</strong> filled in. Pay by
            any method it shows.
          </p>
          <button
            type="submit"
            disabled={busy}
            className="flex min-h-[68px] w-full items-center justify-center rounded-[34px] bg-leaf px-6 py-2.5 text-center font-display text-2xl font-bold leading-[1.15] text-white transition-transform duration-150 ease-[ease] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky enabled:hover:-translate-y-0.5 enabled:active:translate-y-0.5 disabled:opacity-60 phone:min-h-[60px] phone:text-[21px]"
          >
            {busy ? 'Opening Razorpay...' : `Pay ${rupees(plan.price)} with Razorpay`}
          </button>
        </>
      )}
      <p role="status" className="font-bold [overflow-wrap:anywhere]">
        {note}
      </p>
    </form>
  )
}

function Field({
  id,
  label,
  error,
  ...input
}: { id: string; label: string; error: string } & ComponentProps<'input'>) {
  return (
    <div>
      <label htmlFor={id} className="block text-[19px] font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        className={`mt-1.5 block min-h-[58px] w-full rounded-[14px] border-2 bg-white px-[18px] py-2 text-xl font-medium focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky ${
          error ? 'border-[#B3261E]' : 'border-[#4A6A8C]'
        }`}
        {...input}
      />
      <p id={`${id}-error`} className="mt-1 font-bold text-[#B3261E]">
        {error}
      </p>
    </div>
  )
}
