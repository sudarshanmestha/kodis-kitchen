import Image from 'next/image'
import type { Plan } from '@/lib/types'
import { PlanPicker } from './PlanPicker'
import { Waves } from './Waves'
import { sectionAnchor, sectionArt, sectionHeading, sectionLayout } from './styles'

export function PlansSection({ plans, loggedIn }: { plans: Plan[]; loggedIn: boolean }) {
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
        <PlanPicker plans={plans} loggedIn={loggedIn} />
      </div>
      <Waves back="fill-orange" front="fill-sun" className="h-16" />
    </section>
  )
}
