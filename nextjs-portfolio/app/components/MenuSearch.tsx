import type { DishKind } from '@/lib/types'
import { KindIcon } from './KindIcon'

const kinds: { kind: DishKind; label: string }[] = [
  { kind: '', label: 'All' },
  { kind: 'veg', label: 'Veg' },
  { kind: 'non-veg', label: 'Non-veg' },
]

const focus =
  'focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky-light'

type Props = {
  query: string
  onQuery: (query: string) => void
  kind: DishKind
  onKind: (kind: DishKind) => void
  /** Shown while searching, for example "12 dishes". */
  countText: string
}

export function MenuSearch({ query, onQuery, kind, onKind, countText }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 px-[5%] pb-9 phone:gap-2.5 phone:px-[5vw] phone:pb-5">
      <div className="relative min-w-0 flex-[0_1_520px] phone:flex-[1_1_100%]">
        <label htmlFor="dish-search" className="sr-only">
          Search the menu
        </label>
        <svg
          aria-hidden="true"
          width="26"
          height="26"
          viewBox="0 0 26 26"
          fill="none"
          strokeWidth="3.4"
          strokeLinecap="round"
          className="absolute left-5 top-[15px] stroke-navy"
        >
          <circle cx="11" cy="11" r="7.5" />
          <path d="M17 17L23 23" />
        </svg>
        <input
          id="dish-search"
          type="search"
          autoComplete="off"
          placeholder="Search, like biriyani or paneer"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          className={`h-14 w-full rounded-[28px] bg-white pl-[58px] pr-5 text-[19px] text-ink placeholder:text-[#4A6A8C] placeholder:opacity-100 phone:text-[17px] ${focus}`}
        />
      </div>
      <div role="group" aria-label="Show" className="flex gap-2.5 phone:flex-[1_1_100%]">
        {kinds.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => onKind(option.kind)}
            aria-pressed={kind === option.kind}
            className={`inline-flex min-h-14 items-center justify-center gap-2.5 rounded-[28px] px-6 text-[19px] font-bold phone:min-h-12 phone:flex-auto phone:px-3 phone:text-[17px] ${focus} ${
              kind === option.kind ? 'bg-sun text-ink' : 'bg-ink text-white'
            }`}
          >
            {option.kind && <KindIcon kind={option.kind} className="size-5" />}
            {option.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-lg font-medium phone:text-base phone:empty:hidden">
        {countText}
      </p>
    </div>
  )
}
