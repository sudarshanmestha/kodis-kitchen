import Image from 'next/image'
import Link from 'next/link'
import type { Menu } from '@/lib/types'
import { CoastDishes } from './CoastDishes'
import { Waves } from './Waves'
import { sectionArt, sectionFocus, sectionHeading, sectionLayout } from './styles'

export function MenuTeaser({ menu }: { menu: Menu }) {
  return (
    <section id="menu" className="relative bg-navy text-white">
      <Link href="/menu" className={`group gap-12 ${sectionLayout} !min-h-[640px] !pb-10 phone:!min-h-0 phone:!pb-9 phone:!pt-[84px] ${sectionFocus}`}>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col items-start gap-8 phone:flex-none phone:gap-5">
          <h2
            className={`${sectionHeading} text-[clamp(88px,15vw,216px)] leading-[0.9] phone:text-[clamp(52px,17vw,104px)]`}
          >
            Menu
          </h2>
          <span className="inline-flex min-h-[92px] animate-ring items-center gap-5 rounded-[46px] bg-sun py-3 pl-9 pr-3.5 font-display text-[clamp(24px,2.6vw,34px)] font-bold leading-[1.1] text-ink shadow-[0_10px_0_#06305F] transition-[transform,box-shadow] duration-[180ms] ease-[ease] group-hover:-translate-y-1.5 group-hover:scale-[1.04] group-hover:animate-none group-hover:shadow-[0_16px_0_#06305F] group-focus-visible:-translate-y-1.5 group-focus-visible:scale-[1.04] group-focus-visible:animate-none group-focus-visible:shadow-[0_16px_0_#06305F] group-active:translate-y-2 group-active:scale-100 group-active:shadow-[0_2px_0_#06305F] phone:min-h-[72px] phone:w-full phone:justify-between phone:py-2 phone:pl-6 phone:pr-2.5 phone:text-[clamp(20px,5.6vw,28px)]">
            See the full menu
            <span className="flex size-16 flex-none items-center justify-center rounded-full bg-orange-deep phone:size-[52px]">
              <svg
                aria-hidden="true"
                width="34"
                height="34"
                viewBox="0 0 34 34"
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-nudge stroke-white"
              >
                <path d="M5 17H28M18 7L28 17L18 27" />
              </svg>
            </span>
          </span>
        </div>
        <Image
          src="/images/biryani-and-juice.svg"
          alt=""
          width={640}
          height={600}
          unoptimized
          className={`max-w-[640px] flex-[1_1_320px] transition-transform duration-300 ease-[ease] group-hover:-rotate-3 group-hover:scale-[1.04] ${sectionArt}`}
        />
      </Link>
      <CoastDishes menu={menu} />
      <Waves back="fill-sun" front="fill-leaf" />
    </section>
  )
}
