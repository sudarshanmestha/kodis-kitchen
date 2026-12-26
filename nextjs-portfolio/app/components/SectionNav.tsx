import { sectionLinks } from './sectionLinks'

/** Tucked behind the bottom of the hero until the page scrolls, then sticks to the top. */
export function SectionNav() {
  return (
    <nav
      aria-label="Sections"
      className="sticky top-0 z-[5] -mt-[88px] grid grid-cols-3 font-display text-[clamp(16px,2.2vw,30px)] font-bold leading-[1.05] phone:-mt-[60px] phone:text-[clamp(12px,3.5vw,19px)]"
    >
      {sectionLinks.map(({ href, label, color }) => (
        <a
          key={href}
          href={href}
          className={`flex min-h-[88px] items-center px-[8%] py-3 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[-6px] focus-visible:outline-ink phone:min-h-[60px] phone:px-[3vw] phone:py-2 ${color}`}
        >
          {label}
        </a>
      ))}
    </nav>
  )
}
