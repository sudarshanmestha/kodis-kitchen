import Image from 'next/image'
import { rupees } from '@/lib/format'
import { site } from '@/lib/site'
import type { Plan } from '@/lib/types'
import { Waves } from './Waves'
import { sectionAnchor, sectionArt, sectionHeading, sectionLayout } from './styles'

export function PlansSection({ plans }: { plans: Plan[] }) {
  return (
    <section id="plans" className={`relative gap-14 bg-leaf text-white ${sectionLayout} ${sectionAnchor}`}>
      <Image
        src="/images/tiffin.svg"
        alt=""
        width={420}
        height={620}
        unoptimized
        className={`max-h-[620px] max-w-[420px] flex-[1_1_260px] ${sectionArt}`}
      />
      <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-8 phone:flex-none phone:gap-5">
        <h2
          className={`${sectionHeading} text-[clamp(48px,6.6vw,96px)] leading-[1.02] phone:text-[clamp(34px,11.4vw,70px)]`}
        >
          Subscription plans
        </h2>
        <div className="flex flex-col gap-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>
        <p className="text-xl leading-normal phone:text-base phone:leading-normal">
          To subscribe, call or WhatsApp {site.phone}
        </p>
      </div>
      <Waves back="fill-orange" front="fill-sun" className="h-16" />
    </section>
  )
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl px-7 text-ink phone:px-[18px] phone:py-3.5 ${
        plan.featured ? 'bg-sun py-7' : 'bg-white py-5'
      }`}
    >
      <div className="flex-[0_0_170px] phone:flex-auto">
        <h3 className="font-display text-[32px] font-bold leading-[1.1] phone:text-[22px]">
          {plan.name}
        </h3>
        <p className="phone:text-[15px]">{plan.duration}</p>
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
        <p className="text-[17px] font-medium">{rupees(plan.price + plan.coupon)} to spend</p>
      </div>
    </div>
  )
}
