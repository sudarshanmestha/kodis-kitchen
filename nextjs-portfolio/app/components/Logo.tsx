import { site } from '@/lib/site'

/** Set the width with `className`. Use `onDark` on dark backgrounds. */
export function Logo({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const line = onDark ? '#FFFFFF' : '#0B4A8F'

  return (
    <svg
      role="img"
      aria-label={site.name}
      viewBox="262 262 1830 880"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`block h-auto ${className}`}
    >
      {/* KODIS, with the bowl below as the O */}
      <g stroke={line} strokeWidth="94">
        <path d="M317 466V834M541 466L317 687M438 633L557 834" />
        <path d="M1186 466H1257A184 184 0 0 1 1257 834H1186Z" />
        <path d="M1586 466V834" />
        <path d="M2027 520C2003 485 1965 466 1921 466C1857 466 1815 502 1815 556C1815 612 1860 634 1927 652C1994 670 2035 692 2035 746C2035 802 1990 834 1921 834C1868 834 1827 815 1803 776" />
      </g>
      <circle cx="872" cy="650" r="209" fill="#FFFFFF" stroke="#409C4A" strokeWidth="43" />
      <circle cx="872" cy="650" r="159" fill="#CDEAFB" />
      {/* Straw */}
      <path d="M907 675L968 421" stroke="#FFFFFF" strokeWidth="62" strokeLinecap="butt" />
      <path d="M907 675L994 314L1081 287" stroke="#0B4A8F" strokeWidth="31" />
      {onDark && <path d="M970 414L994 314L1081 287" stroke="#FFFFFF" strokeWidth="31" />}
      {/* Water */}
      <path
        d="M713 650C760 604 815 590 872 650C930 710 985 696 1031 650A159 159 0 0 1 713 650Z"
        fill="#2FA3DD"
      />
      <path
        d="M725 711C775 668 825 664 876 713C930 760 975 746 1019 711A159 159 0 0 1 725 711Z"
        fill="#0B4A8F"
      />
      {/* Leaf */}
      <path
        d="M1672 573C1662 500 1686 445 1746 421C1754 490 1730 545 1672 573Z"
        fill={onDark ? '#7CCB7F' : '#409C4A'}
      />
      {/* KITCHEN */}
      <path
        d="M284 997V1119M377 997L284 1079M334 1053L382 1119M577 997V1119M771 997H883M827 997V1119M1186 1019A61 61 0 1 0 1186 1097M1380 997V1119M1483 997V1119M1380 1058H1483M1766 997H1677V1119H1766M1677 1058H1751M1960 1119V997L2068 1119V997"
        stroke={line}
        strokeWidth="29"
      />
    </svg>
  )
}
