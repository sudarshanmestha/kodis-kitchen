import { cookies } from 'next/headers'
import { AccountStrip } from './components/AccountStrip'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { LocationSection } from './components/LocationSection'
import { MenuTeaser } from './components/MenuTeaser'
import { PlansSection } from './components/PlansSection'
import { SectionNav } from './components/SectionNav'
import { getMenu, getPlans } from '@/lib/api'
import { CUSTOMER_COOKIE } from '@/lib/wallet-server'

export default async function HomePage() {
  const [menu, plans] = await Promise.all([getMenu(), getPlans()])
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value

  return (
    <div className="bg-ice leading-normal">
      <AccountStrip token={token} />
      <Hero />
      <SectionNav />
      <main>
        <MenuTeaser menu={menu} />
        <PlansSection plans={plans} loggedIn={Boolean(token)} />
        <LocationSection />
      </main>
      <Footer />
    </div>
  )
}
