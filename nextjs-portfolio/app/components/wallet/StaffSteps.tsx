'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { clockTime, dayMonth, fullDate, rupees, spacedPhone } from '@/lib/format'
import { site } from '@/lib/site'
import type { Birthdays, FoundCustomer, PaidBill, SavedPin } from '@/lib/wallet-types'
import { BirthdayFields, pinFrom, TextField } from '../panel/fields'
import { button, note, panel, panelTitle, row } from '../panel/styles'

type StepProps = { busy: boolean; alert: ReactNode }

/** `amount` is the full bill in rupees. `usedBy` is empty when the subscriber is eating. */
export type Draft = { amount: number; usedBy: string }

const white = `bg-white text-ink ${panel}`
const yellow = `bg-sun text-ink ${panel}`
const bigAmount =
  'mt-1 font-display text-[60px] font-bold leading-[1.05] tracking-[-0.02em] [overflow-wrap:anywhere]'

/** Opens WhatsApp with a ready message; staff press send. */
const whatsApp = (phone: string, message: string) =>
  `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`

function billMessage({ name, amount, balance, at, usedBy }: PaidBill, cancelled: boolean) {
  const when = `${dayMonth(at)} at ${clockTime(at)}`
  if (cancelled) {
    return (
      `Hello ${name}, the ${rupees(amount)} bill from your ${site.name} plan on ${when} was ` +
      `cancelled. Your balance is ${rupees(balance)}.`
    )
  }
  return (
    `Hello ${name}, ${rupees(amount)} was used from your ${site.name} plan` +
    `${usedBy && ` by ${usedBy}`} on ${when}. ${rupees(balance)} is left. ` +
    'If you did not allow this, please reply to this message.'
  )
}

export function LoginForm({
  busy,
  alert,
  onSubmit,
}: StepProps & { onSubmit: (username: string, password: string) => void }) {
  return (
    <form
      className={`flex flex-col gap-3.5 ${white}`}
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        onSubmit(String(form.get('username')), String(form.get('password')))
      }}
    >
      <TextField
        id="staff-username"
        name="username"
        label="Username"
        error=""
        required
        autoComplete="username"
        autoCapitalize="none"
      />
      <TextField
        id="staff-password"
        name="password"
        label="Password"
        error=""
        type="password"
        required
        autoComplete="current-password"
      />
      {alert}
      <button disabled={busy} className={button.green}>
        Sign in
      </button>
    </form>
  )
}

export function FindForm({
  busy,
  alert,
  onSubmit,
}: StepProps & { onSubmit: (phone: string) => void }) {
  return (
    <form
      className={`flex flex-col gap-3.5 ${white}`}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(String(new FormData(event.currentTarget).get('phone')))
      }}
    >
      <TextField
        id="staff-phone"
        name="phone"
        label="Customer's WhatsApp number"
        error=""
        type="tel"
        inputMode="numeric"
        autoComplete="off"
        required
        maxLength={16}
      />
      {alert}
      <button disabled={busy} className={button.green}>
        {busy ? 'Finding...' : 'Find customer'}
      </button>
    </form>
  )
}

export function BillForm({
  customer,
  draft,
  busy,
  alert,
  onReview,
  onPin,
}: StepProps & {
  customer: FoundCustomer
  draft?: Draft
  onReview: (draft: Draft) => void
  onPin: () => void
}) {
  const [amount, setAmount] = useState(draft ? String(draft.amount) : '')
  const [otherPerson, setOtherPerson] = useState(Boolean(draft?.usedBy))
  const [usedBy, setUsedBy] = useState(draft?.usedBy ?? '')
  const [errors, setErrors] = useState({ amount: '', usedBy: '' })

  function review(event: FormEvent) {
    event.preventDefault()
    const toTake = Number(amount) - birthdayDiscount(customer, Number(amount))
    const found = { amount: '', usedBy: '' }
    if (!Number(amount)) found.amount = 'Enter the bill amount.'
    else if (toTake > customer.balance) {
      found.amount = `This is more than the balance of ${rupees(customer.balance)}.`
    }
    if (otherPerson && !usedBy.trim()) found.usedBy = 'Enter their name.'
    setErrors(found)
    if (found.amount || found.usedBy) {
      document.getElementById(found.amount ? 'staff-bill' : 'staff-used-by')?.focus()
      return
    }
    onReview({ amount: Number(amount), usedBy: otherPerson ? usedBy.trim() : '' })
  }

  return (
    <>
      <section className={yellow}>
        <p className="text-[19px]">
          <strong>{customer.name}</strong>, {spacedPhone(customer.phone)}
        </p>
        {customer.plan === null ? (
          <p className="mt-2 text-xl font-bold">No plan yet. The owner can add one.</p>
        ) : (
          <>
            <p className={bigAmount}>{rupees(customer.balance)}</p>
            <p className={`mt-1 ${customer.active ? '' : 'text-xl font-bold'}`}>
              {customer.active
                ? `Balance until ${fullDate(customer.endsOn)}`
                : `Plan ended on ${fullDate(customer.endsOn)}. This balance cannot be used.`}
            </p>
          </>
        )}
        {customer.birthdayDiscount && (
          <p className="mt-2 text-xl font-bold">Birthday today: 10% off this bill</p>
        )}
      </section>
      {customer.active && (
        <form onSubmit={review} noValidate className={`flex flex-col gap-3.5 ${white}`}>
          <TextField
            id="staff-bill"
            label={customer.birthdayDiscount ? 'Full bill amount in ₹' : 'Bill amount in ₹'}
            error={errors.amount}
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            className="!text-[30px] !font-bold"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value.replace(/\D/g, ''))
              setErrors({ ...errors, amount: '' })
            }}
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={otherPerson}
              onChange={(event) => setOtherPerson(event.target.checked)}
              className="size-6 flex-none accent-navy"
            />
            Someone else is using this plan
          </label>
          {otherPerson && (
            <TextField
              id="staff-used-by"
              label="Their name"
              error={errors.usedBy}
              autoComplete="off"
              maxLength={80}
              value={usedBy}
              onChange={(event) => {
                setUsedBy(event.target.value)
                setErrors({ ...errors, usedBy: '' })
              }}
            />
          )}
          <button className={button.green}>Check bill</button>
        </form>
      )}
      {alert}
      <button type="button" disabled={busy} onClick={onPin} className={button.pale}>
        {customer.hasPin ? 'Send PIN again' : 'Set PIN'}
      </button>
    </>
  )
}

/** 10%, rounded up to a whole rupee. Django works it out again when the bill is taken. */
const birthdayDiscount = (customer: FoundCustomer, amount: number) =>
  customer.birthdayDiscount ? Math.ceil(amount / 10) : 0

export function CheckBill({
  customer,
  draft,
  busy,
  alert,
  onTake,
  onBack,
}: StepProps & {
  customer: FoundCustomer
  draft: Draft
  onTake: () => void
  onBack: () => void
}) {
  const discount = birthdayDiscount(customer, draft.amount)
  const toTake = draft.amount - discount

  return (
    <section className={white}>
      <p className="text-[19px]">
        <strong>{customer.name}</strong>, {spacedPhone(customer.phone)}
      </p>
      <dl className="mb-[18px] mt-3.5 text-xl">
        <div className={row}>
          <dt>Balance now</dt>
          <dd className="font-bold">{rupees(customer.balance)}</dd>
        </div>
        {discount > 0 && (
          <>
            <div className={row}>
              <dt>Full bill</dt>
              <dd className="font-bold">{rupees(draft.amount)}</dd>
            </div>
            <div className={`font-bold text-leaf ${row}`}>
              <dt>Birthday discount, 10%</dt>
              <dd>- {rupees(discount)}</dd>
            </div>
          </>
        )}
        <div className={`items-baseline ${row}`}>
          <dt>{discount > 0 ? 'To take' : 'This bill'}</dt>
          <dd className="font-display text-[40px] font-bold leading-[1.1]">{rupees(toTake)}</dd>
        </div>
        <div className={row}>
          <dt>Balance after</dt>
          <dd className="font-bold">{rupees(customer.balance - toTake)}</dd>
        </div>
      </dl>
      <p className={`mb-3.5 ${note}`}>
        {draft.usedBy
          ? `Ask their name. It should be ${draft.usedBy}.`
          : `Ask the customer's name. It should be ${customer.name}.`}
      </p>
      <div className="flex flex-col gap-3.5">
        {alert}
        <button type="button" disabled={busy} onClick={onTake} className={button.green}>
          {busy ? 'Taking...' : `Take ${rupees(toTake)}`}
        </button>
        <button type="button" disabled={busy} onClick={onBack} className={button.pale}>
          Change amount
        </button>
      </div>
    </section>
  )
}

export function BillTaken({
  bill,
  cancelled,
  busy,
  alert,
  onNext,
  onCancel,
}: StepProps & {
  bill: PaidBill
  cancelled: boolean
  onNext: () => void
  onCancel: () => void
}) {
  return (
    <>
      <section className={yellow}>
        <p className="text-xl">
          {cancelled
            ? `${rupees(bill.amount)} went back to ${bill.name}'s balance. Balance now:`
            : `${rupees(bill.amount)} taken from ${bill.name}. Balance left:`}
        </p>
        <p className={bigAmount}>{rupees(bill.balance)}</p>
        <p className="mt-1">
          {fullDate(bill.at)}, {clockTime(bill.at)}
          {bill.usedBy && `. Used by ${bill.usedBy}`}
        </p>
      </section>
      <button type="button" disabled={busy} onClick={onNext} className={button.white}>
        Next customer
      </button>
      {bill.notifyPhone && (
        <a
          href={whatsApp(bill.notifyPhone, billMessage(bill, cancelled))}
          target="_blank"
          rel="noreferrer"
          className={button.pale}
        >
          Tell {bill.name} on WhatsApp
        </a>
      )}
      {alert}
      {!cancelled && (
        <section className={`bg-ice text-ink ${panel}`}>
          <h2 className="text-xl font-bold leading-[1.3]">Wrong amount?</h2>
          <p className="mb-3.5 mt-1.5 text-[19px]">
            Cancel this bill, then take the right amount. You can do this for 10 minutes.
          </p>
          <button type="button" disabled={busy} onClick={onCancel} className={button.red}>
            Cancel this bill
          </button>
        </section>
      )}
    </>
  )
}

export function PinForm({
  phone,
  customerName,
  busy,
  alert,
  onSubmit,
}: StepProps & {
  phone: string
  /** Empty for a new customer. */
  customerName?: string
  onSubmit: (details: { name: string; day: number; month: number }) => void
}) {
  const [name, setName] = useState(customerName ?? '')
  const [birthday, setBirthday] = useState({ day: '', month: '' })
  const [errors, setErrors] = useState({ name: '', birthday: '' })

  function save(event: FormEvent) {
    event.preventDefault()
    const found = {
      name: name.trim() ? '' : "Enter the customer's name.",
      birthday: pinFrom(birthday) ? '' : "Enter the day and month of the customer's birthday.",
    }
    setErrors(found)
    if (found.name || found.birthday) {
      document.getElementById(found.name ? 'staff-name' : 'staff-day')?.focus()
      return
    }
    onSubmit({ name, day: Number(birthday.day), month: Number(birthday.month) })
  }

  return (
    <form onSubmit={save} noValidate className={`flex flex-col gap-3.5 ${white}`}>
      <p className="text-[19px]">
        {customerName
          ? `${customerName}, ${spacedPhone(phone)}, has no PIN yet. Ask for their birthday.`
          : `${spacedPhone(phone)} has no account yet. Check that this number is on WhatsApp.`}
      </p>
      {!customerName && (
        <TextField
          id="staff-name"
          label="Customer's name"
          error={errors.name}
          autoComplete="off"
          maxLength={80}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setErrors({ ...errors, name: '' })
          }}
        />
      )}
      <BirthdayFields
        id="staff"
        own={false}
        value={birthday}
        error={errors.birthday}
        onChange={(value) => {
          setBirthday(value)
          setErrors({ ...errors, birthday: '' })
        }}
      />
      {alert}
      <button disabled={busy} className={button.green}>
        {busy ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}

export function SendPin({ saved: { phone, pin }, onNext }: { saved: SavedPin; onNext: () => void }) {
  const message = `${site.name}: Your login number is ${phone} and your PIN is ${pin}. Log in at ${location.host}/login`

  return (
    <>
      <section className={`flex flex-col gap-3.5 ${white}`}>
        <p className="text-[19px]">
          Send the PIN to <strong>{spacedPhone(phone)}</strong>
        </p>
        <p className="rounded-[18px] rounded-bl bg-ice px-[18px] py-3.5 text-[19px] [overflow-wrap:anywhere]">
          {message}
        </p>
        <a href={`sms:+91${phone}?&body=${encodeURIComponent(message)}`} className={button.green}>
          Send PIN by SMS
        </a>
        <p>Your phone&apos;s message app opens. Press Send there.</p>
      </section>
      <button type="button" onClick={onNext} className={button.white}>
        Next customer
      </button>
    </>
  )
}

const wishMessage = (name: string) =>
  `Happy birthday, ${name}! Warm wishes from all of us at ${site.name}. Your plan gave you 10% ` +
  'extra to spend, and today you also get 10% off one full bill paid from it.'

export function BirthdayList({
  birthdays: { date, today, next },
  busy,
  alert,
  onWished,
}: StepProps & { birthdays: Birthdays; onWished: (id: number) => void }) {
  return (
    <>
      <section className={yellow}>
        <h2 className={panelTitle}>Today, {dayMonth(date)}</h2>
        {today.length === 0 && <p className="mt-2 text-xl">No birthdays today.</p>}
        {today.map(({ id, name, phone, wished }) => (
          <div key={id} className="mt-3.5">
            <p className="font-display text-2xl font-bold">{name}</p>
            {wished ? (
              <p className="mt-1.5 font-bold">Wished</p>
            ) : (
              <div className="mt-2.5 flex flex-col gap-3.5">
                <a
                  href={whatsApp(phone, wishMessage(name))}
                  target="_blank"
                  rel="noreferrer"
                  className={button.green}
                >
                  Wish on WhatsApp
                </a>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onWished(id)}
                  className={button.pale}
                >
                  Mark as wished
                </button>
                <p>WhatsApp opens with the message ready.</p>
              </div>
            )}
          </div>
        ))}
        {alert}
      </section>
      <section className={white}>
        <h2 className={panelTitle}>Next 7 days</h2>
        {next.length === 0 && <p className="mt-2 text-xl">No birthdays.</p>}
        <dl className="mt-3 text-xl">
          {next.map(({ id, name, on }) => (
            <div key={id} className={row}>
              <dt className="min-w-0 [overflow-wrap:anywhere]">{name}</dt>
              <dd className="whitespace-nowrap font-bold">{dayMonth(on)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
