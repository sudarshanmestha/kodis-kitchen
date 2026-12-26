type Props = {
  /** Fill classes. `front` should match the background of the section below. */
  back: string
  front: string
  className?: string
}

/** Two-layer wave along the bottom edge of a `relative` section. */
export function Waves({ back, front, className = 'h-20' }: Props) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute -bottom-px left-0 w-full phone:h-11 ${className}`}
    >
      <path d="M0 26C240 -6 420 4 700 30C980 56 1200 40 1440 14V80H0Z" className={back} />
      <path d="M0 44C260 76 460 66 720 46C980 26 1200 34 1440 58V80H0Z" className={front} />
    </svg>
  )
}
