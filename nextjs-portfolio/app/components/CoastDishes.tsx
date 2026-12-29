import Image from 'next/image'
import Link from 'next/link'
import { rupees } from '@/lib/format'
import type { Menu, MenuItem } from '@/lib/types'

type Dish = {
  title: string
  image: string
  color: string
  /** Takes the price from this dish on the menu, so the two never disagree. */
  menuName?: string
  /** For drinks and scoops that have no single dish on the menu. */
  priceText?: string
}

const dishes: Dish[] = [
  { title: 'Ice cream scoops', image: 'ice-cream', color: 'bg-sun', priceText: 'Starts from ₹30' },
  { title: 'Chicken sukka', image: 'chicken-sukka', color: 'bg-sky-light', menuName: 'Chicken sukka' },
  { title: 'Bangude fry', image: 'bangude-fry', color: 'bg-orange', menuName: 'Bangude' },
  { title: 'Fresh juice', image: 'fresh-juice', color: 'bg-sun', priceText: 'From ₹30' },
  {
    title: 'Paneer ghee roast',
    image: 'paneer-ghee-roast',
    color: 'bg-sky-light',
    menuName: 'Paneer ghee roast',
  },
  {
    title: 'Chicken ghee roast',
    image: 'chicken-ghee-roast',
    color: 'bg-orange',
    menuName: 'Chicken ghee roast',
  },
]

function priceLine({ prices, priceText }: MenuItem) {
  if (prices.length === 2) return `${rupees(prices[0])} half, ${rupees(prices[1])} full`
  if (prices.length) return prices.map(rupees).join(' / ')
  return priceText === 'Seasonal' ? 'Seasonal price' : priceText
}

export function CoastDishes({ menu }: { menu: Menu }) {
  const items = menu.groups.flatMap((group) => group.columns.flat().flatMap((card) => card.items))

  return (
    <div className="flex flex-col gap-6 px-[5%] pb-[136px] phone:gap-4 phone:px-[5vw] phone:pb-[84px]">
      <h2 className="font-display text-[40px] font-bold leading-[1.1] tracking-[-0.01em] phone:text-[27px]">
        Start with the coast
      </h2>
      <ul className="grid grid-cols-6 gap-4 [@media(min-width:641px)_and_(max-width:1100px)]:grid-cols-3 phone:grid-cols-2 phone:gap-3">
        {dishes.map(({ title, image, color, menuName, priceText }) => {
          const item = items.find(({ name }) => name === menuName)
          return (
            <li key={title} className="flex min-w-0">
              <Link
                href="/menu"
                className={`flex min-w-0 flex-1 flex-col gap-1 rounded-3xl px-[18px] py-5 text-ink transition-transform duration-150 ease-[ease] hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-white phone:rounded-[18px] phone:p-3.5 ${color}`}
              >
                <Image
                  src={`/images/dish-${image}.svg`}
                  alt=""
                  width={160}
                  height={112}
                  unoptimized
                  className="mb-2.5 h-auto w-full max-w-[170px] self-center"
                />
                <h3 className="font-display text-xl font-bold leading-[1.2] phone:text-[17px]">
                  {title}
                </h3>
                <p className="text-[17px] font-medium leading-[1.35] phone:text-[15px]">
                  {item ? priceLine(item) : priceText}
                </p>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
