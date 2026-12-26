import Image from 'next/image'
import { site } from '@/lib/site'
import { Waves } from './Waves'
import { sectionAnchor, sectionArt, sectionFocus, sectionHeading, sectionLayout } from './styles'

export function LocationSection() {
  return (
    <section id="location" className={`relative bg-sun ${sectionAnchor}`}>
      <a
        href={site.mapsUrl}
        target="_blank"
        rel="noopener"
        className={`gap-12 ${sectionLayout} ${sectionFocus}`}
      >
        <div className="flex min-w-0 flex-[2_1_320px] flex-col items-start gap-7 phone:flex-none phone:gap-5">
          <h2
            className={`${sectionHeading} text-[clamp(68px,12vw,172px)] leading-[0.9] phone:text-[clamp(52px,17vw,104px)]`}
          >
            Location
          </h2>
          <div className="text-2xl leading-[1.4] phone:text-base phone:leading-[1.4]">
            {site.address.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="mt-3 font-bold">{site.hours}</p>
          </div>
          <span className="inline-flex min-h-16 items-center rounded-[32px] bg-navy px-8 py-2 text-[22px] font-bold text-white phone:min-h-14 phone:w-full phone:justify-center phone:text-lg">
            Open in Google Maps
          </span>
        </div>
        <Image
          src="/images/location-pin.svg"
          alt=""
          width={460}
          height={620}
          unoptimized
          className={`max-h-[620px] max-w-[460px] flex-[1_1_260px] ${sectionArt}`}
        />
      </a>
      <Waves back="fill-orange" front="fill-ink" />
    </section>
  )
}
