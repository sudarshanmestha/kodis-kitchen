import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { LocationSection } from './components/LocationSection'
import { MenuTeaser } from './components/MenuTeaser'
import { PlansSection } from './components/PlansSection'
import { SectionNav } from './components/SectionNav'
import { getMenu, getPlans } from '@/lib/api'

export default async function HomePage() {
  const [menu, plans] = await Promise.all([getMenu(), getPlans()])

  return (
    <div className="bg-ice leading-normal">
      <Hero />
      <SectionNav />
      <main>
        <MenuTeaser menu={menu} />
        <PlansSection plans={plans} />
        <LocationSection />
      </main>
      <Footer />
    </div>
  )
}
