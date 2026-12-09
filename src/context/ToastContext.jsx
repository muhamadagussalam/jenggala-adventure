import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(null)
let counter = 0

const TOAST_STYLE = {
  success: {
    wrap: 'border-forest-200 bg-white',
    icon: 'text-forest-600',
    Icon: CheckCircle2,
  },
  danger: {
    wrap: 'border-red-200 bg-white',
    icon: 'text-red-500',
    Icon: AlertCircle,
  },
  info: {
    wrap: 'border-sky-200 bg-white',
    icon: 'text-sky-500',
    Icon: Info,
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    (message, tone = 'success') => {
      counter += 1
      const id = counter
      setToasts((current) => [...current, { id, message, tone }])
      window.setTimeout(() => remove(id), 4500)
    },
    [remove],
  )

  const value = useMemo(
    () => ({
      push,
      success: (message) => push(message, 'success'),
      error: (message) => push(message, 'danger'),
      info: (message) => push(message, 'info'),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
        {toasts.map((toast) => {
          const style = TOAST_STYLE[toast.tone] || TOAST_STYLE.success
          const Icon = style.Icon
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-float animate-slide-up ${style.wrap}`}
            >
              <Icon className={`mt-0.5 size-4 shrink-0 ${style.icon}`} />
              <p className="flex-1 text-sm font-medium leading-5 text-ink-800">{toast.message}</p>
              <button
                type="button"
                onClick={() => remove(toast.id)}
                className="text-ink-400 transition hover:text-ink-700"
                aria-label="Tutup notifikasi"
              >
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return context
}
