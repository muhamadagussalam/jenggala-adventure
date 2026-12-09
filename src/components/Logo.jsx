import { cx } from '../lib/format'

export function LogoMark({ className = 'size-11', inverse = false }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cx('shrink-0', className)}
      role="img"
      aria-label="Logo Jenggala Adventure"
    >
      <rect width="64" height="64" rx="16" fill={inverse ? '#1B3A28' : '#F6F3E8'} />
      <circle cx="46" cy="17" r="5" fill="#D3A24A" />
      <path d="M8 48 L23 24 L33 39 L40 30 L56 48 Z" fill={inverse ? '#F6F3E8' : '#234A33'} />
      <path d="M20 48 L31 32 L42 48 Z" fill={inverse ? '#96C2A3' : '#6BA57D'} />
      <path d="M15 48 L9 38 L3 48 Z" fill={inverse ? '#6BA57D' : '#96C2A3'} />
      <path d="M50 48 L55 40 L60 48 Z" fill={inverse ? '#6BA57D' : '#96C2A3'} />
      <rect x="8" y="48" width="48" height="4" rx="2" fill="#D3A24A" />
    </svg>
  )
}

export function Logo({ dark = false, compact = false, className = '' }) {
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <LogoMark className="size-11" inverse={!dark} />
      {!compact && (
        <div className="leading-none">
          <div
            className={cx(
              'text-[19px] font-extrabold tracking-tight',
              dark ? 'text-cream-50' : 'text-forest-900',
            )}
          >
            JENGGALA
          </div>
          <div
            className={cx(
              'mt-1 text-[9px] font-semibold tracking-[0.32em]',
              dark ? 'text-cream-300/70' : 'text-forest-600',
            )}
          >
            ADVENTURE
          </div>
        </div>
      )}
    </div>
  )
}
