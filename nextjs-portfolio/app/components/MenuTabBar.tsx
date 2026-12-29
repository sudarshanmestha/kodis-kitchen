import { useEffect, useRef, useState, type CSSProperties } from 'react'

const TAB_WIDTH = 88 // on phones, in px
const ARROW_SPACE = 52
const EASE = 'duration-[420ms] ease-[cubic-bezier(.3,1.35,.5,1)]'

/** Icon paths by section id. Sections without one use the "main" pot. */
const icons: Record<string, string> = {
  diet: 'M9 11H23L21 28H11ZM10 17H22M17 11L19 4L23 3',
  combos: 'M4 23H28M6 23A10 10 0 0 1 26 23M16 13V10M8 27H24',
  starters:
    'M4 15H28C28 22 23 27 16 27S4 22 4 15ZM11 10C9 8 13 7 11 4M16 10C14 8 18 7 16 4M21 10C19 8 23 7 21 4',
  rice: 'M4 16H28C28 23 23 28 16 28S4 23 4 16ZM8 16C8 11 12 9 16 9S24 11 24 16M19 9L26 3M23 11L29 6',
  main: 'M6 13H26V23A4 4 0 0 1 22 27H10A4 4 0 0 1 6 23ZM4 13H28M2 18H6M26 18H30M10 13C10 9 22 9 22 13M16 9V7',
  chaat:
    'M16 5A11.5 11.5 0 1 0 16 28A11.5 11.5 0 1 0 16 5ZM10 12C12 8 20 8 22 12C20 15 12 15 10 12ZM11 20H11.1M16 23H16.1M21 20H21.1',
  drinks: 'M7 9H21L19 28H9ZM8 15H20M21 13A5 5 0 1 0 18 6M23 5L20 9',
  shakes: 'M9 13H23L21 28H11ZM7 13H25M9 13C9 6 23 6 23 13M16 8L18 2M12 19H20',
}

export type Tab = { id: string; name: string }

type Props = {
  tabs: Tab[]
  /** Changes when search or filters show different sections. */
  visibleIds: string
  /** Must have the section on the page by the time it returns. */
  onSelect: (id: string) => void
}

const behavior = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'

/** Bottom navigation that marks the section on screen. On phones it scrolls sideways. */
export function MenuTabBar({ tabs, visibleIds, onSelect }: Props) {
  const barRef = useRef<HTMLDivElement>(null)
  // While the page scrolls to a tapped tab, the sections it passes are not marked.
  const holdUntil = useRef(0)
  const [current, setCurrent] = useState(tabs[0]?.id)
  const [edges, setEdges] = useState({ previous: false, next: false })
  const index = Math.max(0, tabs.findIndex(({ id }) => id === current))

  function updateEdges() {
    const bar = barRef.current
    if (!bar) return
    const previous = bar.scrollLeft > 8
    const next = bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 8
    setEdges((old) => (old.previous === previous && old.next === next ? old : { previous, next }))
  }

  useEffect(() => {
    function markSection() {
      if (Date.now() < holdUntil.current) return
      const sections = tabs.flatMap(({ id }) => document.getElementById(id) ?? [])
      const passed = sections.filter((section) => section.getBoundingClientRect().top < 60)
      const { scrollHeight } = document.documentElement
      // The last section can be too short to ever reach the top of the screen.
      const atEnd = scrollY > 0 && scrollY + innerHeight >= scrollHeight - 2
      const section = atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0])
      if (section) setCurrent(section.id)
    }
    markSection()
    addEventListener('scroll', markSection, { passive: true })
    return () => removeEventListener('scroll', markSection)
  }, [tabs, visibleIds])

  useEffect(() => {
    updateEdges()
    addEventListener('resize', updateEdges)
    return () => removeEventListener('resize', updateEdges)
  }, [])

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const tabWidth = bar.scrollWidth / tabs.length
    bar.scrollTo({ left: (index + 0.5) * tabWidth - bar.clientWidth / 2, behavior: behavior() })
  }, [index, tabs.length])

  /** Moves by whole tabs, so an arrow never covers the first one. */
  function page(direction: 1 | -1) {
    const bar = barRef.current
    if (!bar) return
    const tabWidth = bar.scrollWidth / tabs.length
    const count = Math.max(1, Math.floor((bar.clientWidth - 64) / tabWidth))
    const firstMove = direction === 1 && bar.scrollLeft < 8 ? ARROW_SPACE : 0
    bar.scrollBy({ left: direction * (count * tabWidth - firstMove), behavior: behavior() })
  }

  return (
    <nav
      aria-label="Menu sections"
      className="sticky bottom-0 z-[5] mx-auto w-full max-w-[1120px] text-ink"
    >
      <div
        ref={barRef}
        onScroll={updateEdges}
        className="no-scrollbar overflow-x-auto overflow-y-hidden"
      >
        <div
          className="relative grid pt-7 phone:w-[var(--track)]"
          style={
            {
              '--track': `${tabs.length * TAB_WIDTH}px`,
              gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`,
            } as CSSProperties
          }
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 top-7 rounded-t-[28px] bg-white shadow-[0_-4px_18px_rgba(6,48,95,.28)] phone:rounded-none"
          />
          <div
            aria-hidden="true"
            className={`absolute left-0 top-0 transition-transform ${EASE}`}
            style={{ width: `${100 / tabs.length}%`, transform: `translateX(${index * 100}%)` }}
          >
            <div className="mx-auto mt-0.5 size-16 rounded-full border-[6px] border-white bg-sun" />
          </div>
          {tabs.map(({ id, name }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={id === current ? 'true' : undefined}
              onClick={(event) => {
                event.preventDefault()
                holdUntil.current = Date.now() + 1000
                setCurrent(id)
                onSelect(id)
                document.getElementById(id)?.scrollIntoView({ behavior: behavior(), block: 'start' })
              }}
              className="relative flex h-[92px] min-w-0 flex-col items-center gap-1.5 px-1.5 pt-3.5 text-center text-base font-bold leading-[1.15] focus-visible:rounded-2xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-navy phone:h-[88px] phone:text-sm phone:leading-[1.15]"
            >
              <svg
                aria-hidden="true"
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`flex-none stroke-ink transition-transform ${EASE} ${id === current ? '-translate-y-[23px]' : ''}`}
              >
                <path d={icons[id] ?? icons.main} />
              </svg>
              {name}
            </a>
          ))}
        </div>
      </div>
      {edges.previous && <Arrow side="left" onClick={() => page(-1)} />}
      {edges.next && <Arrow side="right" onClick={() => page(1)} />}
    </nav>
  )
}

function Arrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const left = side === 'left'
  return (
    <div
      className={`pointer-events-none absolute bottom-0 top-7 flex w-[84px] items-center from-white from-[62%] to-white/0 px-1.5 ${
        left ? 'left-0 justify-start bg-gradient-to-r' : 'right-0 justify-end bg-gradient-to-l'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={left ? 'Show earlier sections' : 'Show more sections'}
        className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-navy transition-transform duration-150 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun active:scale-90"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 22 22"
          fill="none"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`stroke-white ${left ? '' : 'animate-more'}`}
        >
          <path d={left ? 'M14 4L7 11L14 18' : 'M8 4L15 11L8 18'} />
        </svg>
      </button>
    </div>
  )
}
