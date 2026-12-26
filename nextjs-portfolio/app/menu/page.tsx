import type { Metadata } from 'next'
import Link from 'next/link'
import { DietJuices } from '../components/DietJuices'
import { Logo } from '../components/Logo'
import { MenuSections } from '../components/MenuSections'
import { getMenu } from '@/lib/api'

export const metadata: Metadata = {
  title: 'Menu',
  description: 'Combos, starters, biriyani, main course, chaat, juices and milkshakes, with prices.',
}

export default async function MenuPage() {
  const { dietJuices, groups } = await getMenu()

  return (
    <div className="menu-page min-h-screen bg-navy pb-[72px] leading-[1.4] text-white">
      <header
        id="top"
        className="relative flex flex-col gap-9 px-[5%] pb-9 pt-10 phone:gap-2 phone:px-[5vw] phone:pb-5 phone:pt-3"
      >
        <Logo
          onDark
          className="absolute right-[5%] top-11 w-[300px] phone:right-[5vw] phone:top-4 phone:w-[27vw]"
        />
        <Link
          href="/"
          className="inline-flex min-h-12 items-center self-start text-xl font-bold underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-light phone:text-base"
        >
          Back to Kodi&apos;s Kitchen
        </Link>
        <h1 className="font-display text-[clamp(80px,12vw,172px)] font-bold leading-[0.86] tracking-[-0.02em] phone:text-[clamp(52px,17vw,104px)]">
          Menu
        </h1>
      </header>
      <MenuSections groups={groups}>
        <DietJuices juices={dietJuices} />
      </MenuSections>
    </div>
  )
}
