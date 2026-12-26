import { rupees } from '@/lib/format'
import type { DietJuice } from '@/lib/types'
import { Waves } from './Waves'

export function DietJuices({ juices }: { juices: DietJuice[] }) {
  return (
    <section
      id="diet"
      className="relative scroll-mt-[72px] bg-leaf px-[5%] pb-[120px] pt-14 phone:px-[5vw] phone:pb-[72px] phone:pt-7"
    >
      <div className="mb-7 flex flex-wrap items-baseline gap-x-6 gap-y-1 phone:mb-4">
        <h2 className="font-display text-[clamp(52px,7vw,96px)] font-bold leading-none tracking-[-0.02em] phone:text-[clamp(32px,10.4vw,68px)]">
          Diet juices
        </h2>
        <p
          lang="kn"
          className="font-kn-display text-[clamp(26px,3vw,40px)] font-bold leading-[1.3] text-sun phone:text-[clamp(20px,6vw,34px)]"
        >
          ಡಯಟ್ ಜ್ಯೂಸ್
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6 phone:grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] phone:gap-3">
        {juices.map((juice) => (
          <JuiceCard key={juice.name} juice={juice} />
        ))}
      </div>
      <Waves back="fill-sun" front="fill-navy" />
    </section>
  )
}

/** Desktop is a column; on phones the card becomes a glass | name | price grid. */
function JuiceCard({ juice }: { juice: DietJuice }) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-3xl bg-mint p-6 text-ink phone:grid phone:grid-cols-[48px_minmax(0,1fr)_auto] phone:content-start phone:gap-x-3.5 phone:gap-y-0.5 phone:rounded-[18px] phone:p-4">
      <div className="flex items-start justify-between phone:contents">
        <JuiceGlass color={juice.color} />
        <span className="rounded-[20px] bg-sun px-3 py-[5px] font-display text-[25px] font-bold leading-[1.1] phone:col-start-3 phone:row-start-1 phone:self-start phone:px-2.5 phone:py-[3px] phone:text-[19px]">
          {rupees(juice.price)}
        </span>
      </div>
      <h3 className="font-display text-[23px] font-bold leading-[1.2] phone:col-start-2 phone:row-start-1 phone:self-end phone:text-[18px]">
        {juice.name}
      </h3>
      <p
        lang="kn"
        className="font-kn-display text-[22px] font-bold leading-[1.35] text-leaf-text phone:col-span-2 phone:col-start-2 phone:row-start-2 phone:text-[17px]"
      >
        {juice.nameKn}
      </p>
      <ul className="mt-1 flex flex-col gap-2.5 phone:col-span-full phone:mt-3 phone:grid phone:grid-cols-[repeat(auto-fit,minmax(134px,1fr))] phone:gap-x-3">
        {juice.benefits.map((benefit) => (
          <li key={benefit.en} className="flex gap-2.5 phone:gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-6 flex-none phone:mt-0.5 phone:size-[18px]"
            >
              <circle cx="12" cy="12" r="12" className="fill-leaf" />
              <path
                d="M7 12.5L10.5 16L17 8.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="min-w-0">
              <div className="text-[17px] font-bold leading-[1.35] phone:text-sm phone:leading-[1.35]">
                {benefit.en}
              </div>
              <div lang="kn" className="font-kn text-[15px] leading-normal phone:text-[13px]">
                {benefit.kn}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function JuiceGlass({ color }: { color: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 92 120"
      className="h-[120px] w-[92px] phone:col-start-1 phone:row-span-2 phone:row-start-1 phone:h-[62px] phone:w-12"
    >
      <path d="M8 22H84L74 116H18Z" fill="#FFFFFF" />
      <path d="M11 44H81L74 112H18Z" fill={color} />
      <path d="M62 44H81L74 112H58Z" fill="#06305F" fillOpacity=".14" />
      <path d="M24 54L29 98" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" />
      <path
        d="M52 44L62 6L78 4"
        fill="none"
        stroke="#E8650A"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
