import type { DishKind } from '@/lib/types'

/** India's food marks: a green dot for veg, a brown triangle for non-veg. */
export function KindIcon({ kind, className }: { kind: Exclude<DishKind, ''>; className?: string }) {
  const color = kind === 'veg' ? '#1F7A2E' : '#8A2B12'
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={className}>
      <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="#FFFFFF" stroke={color} strokeWidth="2.5" />
      {kind === 'veg' ? (
        <circle cx="10" cy="10" r="4.4" fill={color} />
      ) : (
        <path d="M10 5L15 14.4H5Z" fill={color} />
      )}
    </svg>
  )
}
