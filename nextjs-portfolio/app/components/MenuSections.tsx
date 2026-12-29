'use client'

import { useState } from 'react'
import { itemPrice } from '@/lib/format'
import { filterMenu } from '@/lib/menu-search'
import type { DishKind, Menu, MenuCard, MenuGroup } from '@/lib/types'
import { DietJuices } from './DietJuices'
import { KindIcon } from './KindIcon'
import { MenuSearch } from './MenuSearch'

const tones: Record<MenuCard['tone'], string> = {
  green: 'bg-leaf-pale',
  blue: 'bg-sky-pale',
  white: 'bg-white',
  yellow: 'bg-sun-soft',
  orange: 'bg-orange-soft',
}

const chip =
  'inline-flex min-h-12 flex-none items-center rounded-3xl text-lg font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-light phone:min-h-11 phone:px-3.5 phone:text-base'

/** Search, sticky navigation and the menu groups, which collapse on phones only. */
export function MenuSections({ menu }: { menu: Menu }) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<DishKind>('')
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    menu.groups.length ? { [menu.groups[0].id]: true } : {},
  )
  const setGroup = (id: string, value: boolean) => setOpen((prev) => ({ ...prev, [id]: value }))
  const { active, dietJuices, groups, count } = filterMenu(menu, query, kind)

  return (
    <>
      <MenuSearch
        query={query}
        onQuery={setQuery}
        kind={kind}
        onKind={setKind}
        countText={active && count ? `${count} ${count === 1 ? 'dish' : 'dishes'}` : ''}
      />
      <nav
        aria-label="Menu sections"
        className="no-scrollbar sticky top-0 z-[5] flex gap-2 overflow-x-auto bg-ink px-[5%] py-3 phone:px-[5vw] phone:py-2"
      >
        {dietJuices.length > 0 && (
          <a href="#diet" className={`${chip} bg-sun px-5 text-ink`}>
            Diet juices
          </a>
        )}
        {groups.map((group) => (
          <a
            key={group.id}
            href={`#${group.id}`}
            onClick={() => setGroup(group.id, true)}
            className={`${chip} px-[18px] text-mint`}
          >
            {group.chip}
          </a>
        ))}
      </nav>
      <main>
        {dietJuices.length > 0 && <DietJuices juices={dietJuices} />}
        {count === 0 && (
          <div className="flex flex-col items-start gap-5 px-[5%] py-[72px]">
            <h2 className="font-display text-4xl font-bold leading-[1.15]">No dish matches that</h2>
            <p className="text-xl">Try a shorter word, or go back to the whole menu.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setKind('')
              }}
              className="min-h-14 rounded-[28px] bg-sun px-7 text-[19px] font-bold text-ink focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky-light"
            >
              Show the whole menu
            </button>
          </div>
        )}
        {groups.map((group) => (
          <Group
            key={group.id}
            group={group}
            open={active || Boolean(open[group.id])}
            canToggle={!active}
            onToggle={() => setGroup(group.id, !open[group.id])}
          />
        ))}
      </main>
    </>
  )
}

function Group({
  group,
  open,
  canToggle,
  onToggle,
}: {
  group: MenuGroup
  open: boolean
  /** Search results always stay open. */
  canToggle: boolean
  onToggle: () => void
}) {
  const listId = `${group.id}-items`

  return (
    <section
      id={group.id}
      className="scroll-mt-[72px] px-[5%] pt-12 phone:px-[5vw] phone:pt-1"
    >
      <div className="relative mb-6 phone:mb-0 phone:flex phone:min-h-16 phone:items-center phone:border-b-2 phone:border-white/35 phone:py-2.5 phone:pr-14">
        <h2 className="font-display text-[clamp(40px,5vw,64px)] font-bold leading-none tracking-[-0.01em] phone:text-[clamp(18px,5.4vw,30px)]">
          {group.title}
        </h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`${open ? 'Hide' : 'Show'} ${group.title}`}
          className={`absolute inset-0 hidden items-center justify-end focus-visible:outline focus-visible:outline-4 focus-visible:outline-sky-light ${canToggle ? 'phone:flex' : ''}`}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-sun">
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`stroke-ink ${open ? 'rotate-180' : ''}`}
            >
              <path d="M4 8L11 15L18 8" />
            </svg>
          </span>
        </button>
      </div>
      <div
        id={listId}
        className={`flex flex-wrap items-start gap-6 phone:gap-3 phone:pb-2 phone:pt-3 ${open ? '' : 'phone:hidden'}`}
      >
        {group.columns.map((cards, column) => (
          <div
            key={column}
            className="flex min-w-0 flex-[1_1_300px] flex-col gap-6 phone:flex-[1_1_260px] phone:gap-3"
          >
            {cards.map((card, index) => (
              <Card key={card.title || index} card={card} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function Card({ card }: { card: MenuCard }) {
  return (
    <div
      className={`rounded-3xl px-7 pb-5 pt-6 text-ink phone:rounded-[18px] phone:px-4 phone:pb-2 phone:pt-3.5 phone:text-base phone:leading-[1.4] ${tones[card.tone]}`}
    >
      {card.title && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-ink/20 pb-2.5">
          <h3 className="font-display text-[27px] font-bold leading-[1.2] phone:text-[19px]">
            {card.title}
          </h3>
          <span className="text-base leading-[1.4] phone:text-sm phone:leading-[1.4]">{card.note}</span>
        </div>
      )}
      <ul className="divide-y divide-ink/20">
        {card.items.map((item) => (
          <li key={item.name} className="py-1.5 phone:py-2">
            <div className="flex justify-between gap-4">
              <span className="flex min-w-0 gap-2.5 font-medium">
                <span className="mt-1 size-4 flex-none">
                  {item.kind && <KindIcon kind={item.kind} className="size-4" />}
                </span>
                <span className="min-w-0">
                  {item.name}
                  {item.kind && (
                    <span className="sr-only">, {item.kind}</span>
                  )}
                </span>
              </span>
              <span className="flex-none font-bold">{itemPrice(item)}</span>
            </div>
            {item.description && (
              <div className="pl-[26px] text-base leading-[1.4] phone:text-sm phone:leading-[1.4]">
                {item.description}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
