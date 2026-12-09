import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, Loader2, Search, X } from 'lucide-react'
import { cx, initials } from '../lib/format'
import { DOT_CLASS, TONE_CLASS } from '../lib/constants'

const VARIANTS = {
  primary: 'bg-forest-900 text-cream-50 hover:bg-forest-800 shadow-sm',
  secondary: 'border border-cream-300 bg-white text-ink-800 hover:bg-cream-50',
  soft: 'bg-forest-100 text-forest-800 hover:bg-forest-200',
  ghost: 'text-ink-600 hover:bg-cream-200/70 hover:text-ink-900',
  outline: 'border border-forest-700 text-forest-800 hover:bg-forest-50',
  gold: 'bg-gold-500 text-forest-950 hover:bg-gold-400 shadow-sm',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  'danger-soft': 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
}

const SIZES = {
  sm: 'h-9 gap-1.5 px-3 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-5 text-sm',
  icon: 'size-9',
  'icon-sm': 'size-8',
}

export function buttonClass(variant = 'primary', size = 'md', className = '') {
  return cx(
    'inline-flex items-center justify-center rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  )
}

export function Button({ variant = 'primary', size = 'md', className, children, ...props }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...props}>
      {children}
    </button>
  )
}

export function IconButton({ variant = 'ghost', size = 'icon', className, children, ...props }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...props}>
      {children}
    </button>
  )
}

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cx('rounded-2xl border border-cream-200 bg-white shadow-card', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, className }) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h3 className="text-base font-bold text-ink-900">{title}</h3>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Badge({ tone = 'neutral', dot = false, className, children }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
        TONE_CLASS[tone] || TONE_CLASS.neutral,
        className,
      )}
    >
      {dot && <span className={cx('size-1.5 rounded-full', DOT_CLASS[tone] || DOT_CLASS.neutral)} />}
      {children}
    </span>
  )
}

export function StatusBadge({ status, tone }) {
  return (
    <Badge tone={tone} dot>
      {status}
    </Badge>
  )
}

const FIELD_BASE =
  'w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-forest-400 focus:ring-4 focus:ring-forest-100 disabled:cursor-not-allowed disabled:bg-cream-50 disabled:text-ink-400'

export function Input({ className, ...props }) {
  return <input className={cx(FIELD_BASE, className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx(FIELD_BASE, 'pr-9', className)} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx(FIELD_BASE, 'min-h-24 resize-y', className)} {...props} />
}

export function Field({ label, htmlFor, hint, error, required, className, children }) {
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink-600">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-400">{hint}</p>
      ) : null}
    </div>
  )
}

const MODAL_SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Tutup"
        className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-cream-200 bg-cream-50 shadow-float animate-slide-up sm:rounded-3xl',
          MODAL_SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-cream-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-ink-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
          </div>
          <IconButton size="icon-sm" onClick={onClose} aria-label="Tutup dialog">
            <X className="size-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-cream-200 bg-white px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Ya, lanjutkan',
  variant = 'danger',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-6 text-ink-600">{message}</p>
    </Modal>
  )
}

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-forest-600">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-[28px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const STAT_TONES = {
  forest: 'bg-forest-100 text-forest-700',
  gold: 'bg-gold-300/35 text-gold-600',
  sky: 'bg-sky-100 text-sky-700',
  rose: 'bg-red-100 text-red-600',
  cream: 'bg-cream-200 text-ink-700',
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'forest', hintTone }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-ink-900">{value}</p>
          {hint && (
            <p
              className={cx(
                'mt-1.5 text-xs font-medium',
                hintTone === 'danger'
                  ? 'text-red-600'
                  : hintTone === 'success'
                    ? 'text-forest-600'
                    : 'text-ink-400',
              )}
            >
              {hint}
            </p>
          )}
        </div>
        {Icon && (
          <span className={cx('grid size-11 shrink-0 place-items-center rounded-xl', STAT_TONES[tone])}>
            <Icon className="size-5" />
          </span>
        )}
      </div>
    </Card>
  )
}

export function Avatar({ name, size = 'md', className }) {
  const sizes = {
    sm: 'size-8 text-[10px]',
    md: 'size-10 text-xs',
    lg: 'size-12 text-sm',
  }
  return (
    <span
      className={cx(
        'inline-grid shrink-0 place-items-center rounded-full bg-forest-100 font-bold text-forest-800 ring-1 ring-forest-200',
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

export function ProgressBar({ value = 0, tone = 'forest', className }) {
  const tones = {
    forest: 'bg-forest-500',
    gold: 'bg-gold-500',
    danger: 'bg-red-500',
    sky: 'bg-sky-500',
  }
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-cream-200', className)}>
      <div
        className={cx('h-full rounded-full transition-all', tones[tone] || tones.forest)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Cari…', className }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="pl-10"
      />
    </div>
  )
}

export function Tabs({ items, value, onChange, className }) {
  return (
    <div className={cx('no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-cream-200/70 p-1', className)}>
      {items.map((item) => {
        const active = item.key === value
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={cx(
              'inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition',
              active ? 'bg-white text-forest-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cx(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  active ? 'bg-forest-100 text-forest-700' : 'bg-white/60 text-ink-400',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Table({ children, className, minWidth = 'min-w-[720px]' }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cx('w-full text-sm', minWidth, className)}>{children}</table>
    </div>
  )
}

export function TH({ children, className }) {
  return (
    <th
      className={cx(
        'whitespace-nowrap border-b border-cream-200 px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function TD({ children, className }) {
  return (
    <td className={cx('border-b border-cream-100 px-4 py-3.5 align-middle text-ink-700', className)}>
      {children}
    </td>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-cream-300 bg-cream-50/60 px-6 py-14 text-center',
        className,
      )}
    >
      {Icon && (
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-forest-100 text-forest-600">
          <Icon className="size-6" />
        </span>
      )}
      <h3 className="text-sm font-bold text-ink-800">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function PageLoader({ label = 'Memuat data…' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-ink-500">
      <Loader2 className="size-7 animate-spin text-forest-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

export function InlineLoader({ label = 'Memproses…' }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-500">
      <Loader2 className="size-4 animate-spin" />
      {label}
    </span>
  )
}

const ALERT_TONES = {
  info: { wrap: 'border-sky-200 bg-sky-50 text-sky-900', Icon: Info },
  success: { wrap: 'border-forest-200 bg-forest-50 text-forest-900', Icon: CheckCircle2 },
  warning: { wrap: 'border-amber-200 bg-amber-50 text-amber-900', Icon: AlertCircle },
  danger: { wrap: 'border-red-200 bg-red-50 text-red-900', Icon: AlertCircle },
}

export function Alert({ tone = 'info', title, children, className }) {
  const style = ALERT_TONES[tone] || ALERT_TONES.info
  const Icon = style.Icon
  return (
    <div className={cx('flex items-start gap-3 rounded-xl border px-4 py-3', style.wrap, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="text-sm leading-6">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  )
}

export function Switch({ checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && (
        <div>
          {label && <p className="text-sm font-semibold text-ink-800">{label}</p>}
          {description && <p className="text-xs text-ink-500">{description}</p>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-400 focus-visible:ring-offset-2',
          checked ? 'bg-forest-700' : 'bg-cream-300',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

export function InfoRow({ label, value, className }) {
  return (
    <div className={cx('flex items-start justify-between gap-4 py-2', className)}>
      <span className="text-xs font-medium text-ink-400">{label}</span>
      <span className="text-right text-sm font-semibold text-ink-800">{value}</span>
    </div>
  )
}
