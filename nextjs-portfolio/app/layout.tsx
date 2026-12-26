import type { Metadata } from 'next'
import { Baloo_Tamma_2, Mukta, Noto_Sans_Kannada, Poppins } from 'next/font/google'
import { site } from '@/lib/site'
import './globals.css'

const poppins = Poppins({ subsets: ['latin'], weight: '700', variable: '--font-poppins' })
const mukta = Mukta({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-mukta' })
// Kannada is only used on the menu page, so it is not preloaded everywhere.
const balooTamma = Baloo_Tamma_2({ weight: '700', variable: '--font-baloo-tamma', preload: false })
const notoKannada = Noto_Sans_Kannada({
  weight: '400',
  variable: '--font-noto-kannada',
  preload: false,
})

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description: `${site.name} in Kodikal, Mangalore. See the full menu, subscription plans and location. ${site.hours}.`,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} ${mukta.variable} ${balooTamma.variable} ${notoKannada.variable}`}
    >
      <body className="font-body text-lg text-ink">{children}</body>
    </html>
  )
}
