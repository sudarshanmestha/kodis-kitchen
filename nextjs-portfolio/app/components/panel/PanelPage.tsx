import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '../Logo'

export const headerLink =
  'inline-flex min-h-12 items-center text-xl font-bold underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky-light phone:text-base'

export const pageTitle =
  'font-display text-[88px] font-bold leading-none tracking-[-0.02em] outline-none [overflow-wrap:anywhere] phone:text-[44px] phone:leading-none'

/** The navy page with a logo. `left` replaces the link back to the home page. */
export function PanelPage({ left, children }: { left?: ReactNode; children: ReactNode }) {
  return (
    <div className="navy-page flex min-h-screen flex-col gap-8 bg-navy px-[5%] pb-[72px] pt-10 leading-[1.4] text-white phone:gap-5 phone:px-[5vw] phone:pb-10 phone:pt-3">
      <header className="flex items-center justify-between gap-4">
        {left ?? (
          <Link href="/" className={headerLink}>
            Back to Kodi&apos;s Kitchen
          </Link>
        )}
        <Logo onDark className="w-[220px] flex-none phone:w-[27vw]" />
      </header>
      {children}
    </div>
  )
}
