import Image from 'next/image'
import { site } from '@/lib/site'
import { Logo } from './Logo'
import { sectionLinks } from './sectionLinks'

export function Hero() {
  return (
    <header
      id="top"
      className="relative z-[6] min-h-[712px] overflow-hidden bg-white px-[5%] py-14 phone:min-h-0 phone:px-[5vw] phone:pb-[116px] phone:pt-[30px]"
    >
      <Backdrop />
      <h1 className="relative">
        <Logo className="w-[min(52%,720px)] phone:w-[58vw]" />
      </h1>
      <p className="relative mt-[26px] font-display text-[32px] font-bold leading-[1.2] text-navy phone:mt-[18px] phone:text-[clamp(16px,4.7vw,30px)]">
        {site.tagline}
      </p>
      <p className="relative mt-2.5 flex items-center gap-3 font-display text-2xl font-bold leading-[1.2] text-leaf phone:text-[clamp(15px,4.2vw,24px)] phone:leading-[1.2]">
        <LeafIcon />
        Veg &amp; Non-Veg
        <FishIcon />
      </p>
      <p className="relative mt-[18px] text-[21px] font-medium leading-[1.3] phone:mt-2.5 phone:text-base phone:leading-[1.3]">
        {site.hours} in {site.area}
      </p>
      <Image
        src="/images/burger-board.webp"
        alt="Burger, fries and ketchup on a wooden board"
        width={1400}
        height={1061}
        preload
        sizes="(max-width: 640px) 72vw, 54vw"
        className="absolute right-[-25%] top-[-84px] h-auto w-[54%] max-w-none phone:right-[-39vw] phone:top-[-3vw] phone:w-[72vw]"
      />
      <div className="absolute bottom-28 right-[5%] grid w-[max(45%,min(560px,90%))] grid-cols-3 gap-4 text-center font-display text-[clamp(18px,1.6vw,24px)] font-bold leading-[1.15] phone:relative phone:bottom-auto phone:right-auto phone:mt-[22px] phone:w-full phone:grid-cols-1 phone:gap-3.5 phone:text-[19px]">
        {sectionLinks.map(({ href, label, color }) => (
          <a
            key={href}
            href={href}
            className={`flex min-h-[92px] items-center justify-center rounded-3xl border-4 border-white px-3.5 py-2.5 shadow-[0_8px_0_#06305F] transition-transform duration-150 ease-[ease] hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[-6px] focus-visible:outline-ink active:translate-y-[5px] phone:min-h-[58px] phone:rounded-[20px] phone:shadow-[0_6px_0_#06305F] ${color}`}
          >
            {label}
          </a>
        ))}
      </div>
    </header>
  )
}

/** Pale blue hill, sun and sea behind the hero content. */
function Backdrop() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 712"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        <path
          d="M560 712C700 600 760 420 960 330C1120 258 1290 270 1440 190V712Z"
          className="fill-sky-pale"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className="absolute right-[-15%] top-[-210px] h-auto w-[46%] phone:right-[-38vw] phone:top-[-34vw] phone:w-[84vw]"
      >
        <circle cx="300" cy="300" r="298" className="fill-sun-pale" />
        <circle cx="300" cy="300" r="252" className="fill-orange" />
        <circle cx="300" cy="300" r="206" className="fill-sun" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 190"
        preserveAspectRatio="none"
        className="absolute -bottom-px left-0 h-[190px] w-full phone:h-[120px]"
      >
        <path
          d="M0 62C240 0 440 10 700 60C960 110 1200 90 1440 34V190H0Z"
          className="fill-sky-light"
        />
        <path d="M0 96C260 150 460 140 720 104C980 68 1200 66 1440 112V190H0Z" className="fill-sky" />
        <path
          d="M0 150C240 108 440 116 700 146C960 176 1200 170 1440 136V190H0Z"
          className="fill-navy"
        />
      </svg>
    </>
  )
}

function LeafIcon() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="768 1244 76 76">
      <path
        d="M772 1314C768 1268 792 1249 840 1249C842 1292 818 1316 784 1308L816 1273"
        className="fill-leaf-bright"
      />
    </svg>
  )
}

function FishIcon() {
  return (
    <svg aria-hidden="true" width="52" height="26" viewBox="1468 1250 122 64">
      <path
        d="M1471 1282C1500 1248 1535 1248 1559 1278L1586 1256V1309L1559 1287C1535 1318 1498 1316 1471 1282Z"
        className="fill-sky"
      />
      <circle cx="1496" cy="1277" r="6" fill="#FFFFFF" />
    </svg>
  )
}
