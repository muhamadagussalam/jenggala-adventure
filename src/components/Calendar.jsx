import { ChevronLeft, ChevronRight } from 'lucide-react'
import { calendarMatrix, cx, formatMonthYear, iso, todayISO, WEEKDAYS_SHORT } from '../lib/format'
import { Button } from './ui'

export function CalendarGrid({
  month,
  onPrev,
  onNext,
  onToday,
  dayInfo,
  selected,
  onSelect,
}) {
  const weeks = calendarMatrix(month.getFullYear(), month.getMonth())
  const today = todayISO()

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-ink-900">{formatMonthYear(iso(month))}</h3>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="icon-sm" onClick={onPrev} aria-label="Bulan sebelumnya">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="secondary" size="sm" onClick={onToday}>
            Hari ini
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={onNext} aria-label="Bulan berikutnya">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAYS_SHORT.map((label, index) => (
          <div
            key={label}
            className={cx(
              'pb-1 text-center text-[9px] font-bold uppercase tracking-wider sm:text-[10px]',
              index >= 5 ? 'text-gold-600' : 'text-ink-400',
            )}
          >
            {label}
          </div>
        ))}

        {weeks.flat().map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="min-h-14 rounded-xl bg-cream-50/50 sm:min-h-20" />
          }
          const key = iso(date)
          const info = dayInfo?.(date) || {}
          const isToday = key === today
          const isSelected = key === selected

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect?.(key)}
              className={cx(
                'relative flex min-h-14 flex-col items-start gap-0.5 rounded-xl border p-1.5 text-left transition sm:min-h-20 sm:p-2',
                info.className || 'border-cream-200 bg-white hover:border-forest-300',
                isToday && 'border-forest-500',
                isSelected && 'ring-2 ring-forest-600 ring-offset-1 ring-offset-cream-50',
              )}
            >
              <span
                className={cx(
                  'text-[11px] font-bold sm:text-xs',
                  isToday ? 'text-forest-800' : 'text-ink-600',
                )}
              >
                {date.getDate()}
              </span>
              {info.label && (
                <span className={cx('text-[9px] font-semibold leading-tight sm:text-[10px]', info.labelClass)}>
                  {info.label}
                </span>
              )}
              {info.sublabel && (
                <span className="text-[8px] leading-tight text-ink-400 sm:text-[9px]">{info.sublabel}</span>
              )}
              {isToday && (
                <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-gold-500 sm:right-2 sm:top-2" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
