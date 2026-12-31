'use client'

import Link from 'next/link'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { rupees } from '@/lib/format'
import type { Plan } from '@/lib/types'

const focus =
  'focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-ink'

const button =
  'inline-flex min-h-[68px] items-center justify-center rounded-[34px] px-10 py-2.5 text-center font-display text-2xl font-bold leading-[1.15] phone:min-h-[60px] phone:w-full phone:px-5 phone:py-2 phone:text-xl phone:leading-[1.15]'

const press = `transition-transform duration-150 ease-[ease] hover:-translate-y-0.5 active:translate-y-0.5 ${focus}`

/** Choose a plan, then agree to its terms, then go on to the payment page. */
export function PlanPicker({ plans, loggedIn }: { plans: Plan[]; loggedIn: boolean }) {
  const [planId, setPlanId] = useState(() => (plans.find((p) => p.featured) ?? plans[0])?.id)
  const [showTerms, setShowTerms] = useState(false)
  const plan = plans.find(({ id }) => id === planId)
  if (!plan) return null

  /** Changes the step and moves the reader to it. */
  function go(terms: boolean) {
    flushSync(() => setShowTerms(terms))
    document
      .getElementById(terms ? 'terms-title' : `plan-${planId}`)
      ?.focus({ preventScroll: true })
    document.getElementById('plans')?.scrollIntoView({ block: 'start' })
  }

  if (showTerms) return <Terms plan={plan} onBack={() => go(false)} />

  return (
    <>
      <div role="radiogroup" aria-label="Choose a plan" className="flex flex-col gap-3.5">
        {plans.map((option) => (
          <PlanCard
            key={option.id}
            plan={option}
            selected={option.id === planId}
            onSelect={() => setPlanId(option.id)}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-4 phone:flex-col phone:items-stretch phone:gap-3.5">
        <button type="button" onClick={() => go(true)} className={`${button} ${press} bg-sun text-ink`}>
          Subscribe
        </button>
        <p className="min-w-0 flex-[1_1_300px] text-[19px] leading-[1.4] phone:flex-none phone:text-base phone:leading-[1.4]">
          Non-refundable. Use your plan at least once every 30 days, or it will close and your
          balance will be cancelled.
        </p>
      </div>
      <Link
        href={loggedIn ? '/account' : '/login'}
        className={`inline-flex min-h-11 items-center self-start text-[21px] font-bold underline ${focus}`}
      >
        {loggedIn
          ? 'See your balance and purchases'
          : 'Already subscribed? Log in to see your balance'}
      </Link>
    </>
  )
}

function PlanCard({
  plan,
  selected,
  onSelect,
}: {
  plan: Plan
  selected: boolean
  onSelect: () => void
}) {
  const toSpend = rupees(plan.price + plan.coupon)

  return (
    <div
      className={`relative flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl px-7 py-6 text-ink focus-within:outline focus-within:outline-4 focus-within:outline-offset-[3px] focus-within:outline-ink hover:shadow-[0_0_0_3px_#FFFFFF] phone:px-[18px] phone:py-3.5 ${
        selected ? 'bg-sun' : 'bg-white'
      }`}
    >
      {/* Covers the whole card, so a tap anywhere chooses the plan. */}
      <input
        type="radio"
        name="plan"
        id={`plan-${plan.id}`}
        checked={selected}
        onChange={onSelect}
        aria-label={`${plan.name}, ${plan.days} days, prepaid, pay ${rupees(plan.price)} and get ${toSpend} to spend`}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
      <div className="flex flex-[0_0_220px] items-center gap-4 phone:flex-auto phone:gap-3">
        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" className="flex-none">
          <circle cx="16" cy="16" r="14" fill="#FFFFFF" strokeWidth="3" className="stroke-ink" />
          {selected && <circle cx="16" cy="16" r="8" className="fill-navy" />}
        </svg>
        <div>
          <h3 className="font-display text-[32px] font-bold leading-[1.1] phone:text-[22px]">
            {plan.name}
          </h3>
          <p className="phone:text-[15px]">{plan.days} days, prepaid</p>
        </div>
      </div>
      <div className="flex-none rounded-xl bg-orange px-[18px] py-2 leading-tight outline-dashed outline-2 outline-offset-[-6px] outline-ink phone:order-3 phone:mt-2 phone:flex-[1_1_100%] phone:px-4 phone:py-[9px]">
        <strong className="block text-[19px] leading-tight phone:text-base phone:leading-tight">
          {rupees(plan.coupon)} extra coupon
        </strong>
        <span className="text-base leading-tight phone:text-sm phone:leading-tight">
          Use it on anything you like
        </span>
      </div>
      <div className="ml-auto text-right">
        <p className="font-display text-[40px] font-bold leading-[1.1] phone:text-[26px]">
          {rupees(plan.price)}
        </p>
        <p className="text-[17px] font-medium phone:text-[15px]">{toSpend} to spend</p>
      </div>
    </div>
  )
}

function Terms({ plan, onBack }: { plan: Plan; onBack: () => void }) {
  const [agreed, setAgreed] = useState(false)
  const pay = rupees(plan.price)
  const toSpend = rupees(plan.price + plan.coupon)
  const coupon = rupees(plan.coupon)
  // Django applies the last two rules (vercelapp_backend/dapp/wallet/models.py).
  const terms = [
    {
      title: `Pay ${pay} and get ${toSpend} to spend.`,
      text: 'You can use it for anything on our menu.',
    },
    {
      title: 'This payment is non-refundable.',
      text: 'After you subscribe, you can use your balance only to buy food and drinks from us. It cannot be exchanged for cash.',
    },
    {
      title: `You get a ${coupon} extra coupon.`,
      text: `It is already included in your ${toSpend}.`,
    },
    {
      title: 'Use your plan at least once every 30 days.',
      text: 'If you buy nothing for 30 days in a row, your subscription will close. Any balance left will be cancelled and not refunded.',
    },
    {
      title: `Your plan is valid for ${plan.days} days.`,
      text: `Subscribe again before it ends and the balance you have left moves to your new plan, with ${plan.days} more days to use it. If you do not, that balance will be cancelled.`,
    },
  ]

  return (
    <div className="rounded-2xl bg-white px-9 py-8 text-ink phone:px-5 phone:py-[22px]">
      <h3
        id="terms-title"
        tabIndex={-1}
        className="font-display text-[32px] font-bold leading-[1.15] outline-none phone:text-[25px]"
      >
        Terms and conditions
      </h3>
      <p className="mb-[18px] mt-1.5 text-xl phone:text-[17px]">
        {plan.name} plan
      </p>
      <ul>
        {terms.map(({ title, text }) => (
          <li key={title} className="border-t border-ink/20 py-3.5 phone:text-base">
            <strong className="block text-[21px] leading-[1.3] phone:text-lg phone:leading-[1.3]">
              {title}
            </strong>
            {text}
          </li>
        ))}
      </ul>
      <label className="mt-2 flex min-h-12 cursor-pointer items-center gap-3.5 border-t border-ink/20 pb-1 pt-3.5 text-[19px] font-bold leading-[1.35] phone:text-[17px]">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className={`size-7 flex-none accent-navy ${focus}`}
        />
        I have read and agree to these terms
      </label>
      <div className="mt-[18px] flex flex-wrap gap-3.5 phone:flex-col">
        {agreed ? (
          <Link href={`/pay/${plan.id}`} className={`${button} ${press} bg-leaf text-white`}>
            Agree and pay {pay}
          </Link>
        ) : (
          <button
            type="button"
            disabled
            aria-describedby="agree-hint"
            className={`${button} cursor-not-allowed bg-[#D5DDE5] text-[#4A5B6E]`}
          >
            Agree and pay {pay}
          </button>
        )}
        <button type="button" onClick={onBack} className={`${button} ${press} bg-ice text-ink`}>
          Change plan
        </button>
      </div>
      <p id="agree-hint" className="mt-3">
        {!agreed && 'Tick the box above to continue to payment.'}
      </p>
    </div>
  )
}
