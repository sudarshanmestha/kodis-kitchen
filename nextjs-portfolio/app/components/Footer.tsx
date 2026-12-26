import { site } from '@/lib/site'

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-ink px-[5%] py-9 text-ice phone:flex-col phone:items-start phone:px-[5vw] phone:py-7 phone:text-base">
      <p className="font-display text-[26px] font-bold leading-normal">{site.name}</p>
      <p>{site.domain}</p>
      <a
        href="#top"
        className="inline-flex min-h-11 items-center underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-sky-light"
      >
        Back to top
      </a>
    </footer>
  )
}
