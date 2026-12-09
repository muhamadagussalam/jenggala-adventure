import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Undo2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { USE_MOCK } from '../lib/api'
import { APP, NAV_SECTIONS, PAGE_TITLES } from '../lib/constants'
import { cx, formatDate, todayISO } from '../lib/format'
import { Logo } from './Logo'
import { Avatar, IconButton, buttonClass } from './ui'

const ICONS = {
  dashboard: LayoutDashboard,
  calendar: CalendarDays,
  clipboard: ClipboardList,
  return: Undo2,
  package: Package,
  users: Users,
  wallet: Wallet,
  chart: BarChart3,
  shield: ShieldCheck,
  settings: Settings,
}

function pageTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  if (/^\/barang\/.+\/edit$/.test(pathname)) return 'Edit Barang'
  if (pathname.startsWith('/penyewaan/')) return 'Detail Penyewaan'
  return APP.name
}

function PageFallback() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-center">
      <span className="size-9 animate-spin rounded-full border-[3px] border-cream-300 border-t-forest-700" />
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Memuat halaman…</p>
    </div>
  )
}

function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()

  return (
    <aside
      className={cx(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-forest-950 text-cream-100 transition-transform duration-300 lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_-5%,rgba(107,165,125,0.22),transparent_45%),radial-gradient(circle_at_90%_100%,rgba(211,162,74,0.12),transparent_40%)]" />

      <div className="relative flex items-center justify-between px-5 pb-5 pt-6">
        <Logo dark />
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-cream-300/70 hover:bg-white/10 hover:text-cream-50 lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="relative no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((item) => item.roles.includes(user?.peran))
          if (!items.length) return null
          return (
            <div key={section.label} className="mb-4">
              <p className="px-3 pb-1.5 pt-2 text-[9px] font-bold uppercase tracking-[0.22em] text-cream-300/35">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = ICONS[item.icon] || Package
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cx(
                          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors',
                          isActive
                            ? 'bg-cream-50 text-forest-900 shadow-sm'
                            : 'text-cream-200/70 hover:bg-white/5 hover:text-cream-50',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={cx(
                              'size-[18px] shrink-0 transition-colors',
                              isActive ? 'text-forest-700' : 'text-cream-300/55 group-hover:text-cream-200',
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                          {isActive && <span className="ml-auto size-1.5 rounded-full bg-gold-500" />}
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="relative border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5 ring-1 ring-inset ring-white/5">
          <Avatar name={user?.nama} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-cream-50">{user?.nama}</p>
            <p className="text-[10px] font-medium text-cream-300/60">{user?.peran}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-1.5 text-cream-300/60 transition hover:bg-white/10 hover:text-cream-50"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        {USE_MOCK && (
          <p className="mt-2 px-1 text-[10px] font-medium text-cream-300/40">
            Mode demo · data disimpan di browser
          </p>
        )}
      </div>
    </aside>
  )
}

export default function Layout() {
  const { user } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const title = pageTitle(location.pathname)

  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar open={open} onClose={() => setOpen(false)} />

      {open && (
        <button
          type="button"
          aria-label="Tutup menu"
          className="fixed inset-0 z-30 bg-forest-950/40 backdrop-blur-sm animate-fade-in lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <header className="sticky top-0 z-20 border-b border-cream-200 bg-cream-50/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <IconButton className="lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu className="size-5" />
          </IconButton>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-ink-900">{title}</h1>
              {USE_MOCK && (
                <span className="hidden rounded-full bg-gold-300/40 px-2 py-0.5 text-[10px] font-bold text-gold-600 ring-1 ring-inset ring-gold-300 sm:inline">
                  MODE DEMO
                </span>
              )}
            </div>
            <p className="hidden text-[11px] font-medium text-ink-400 sm:block">
              {formatDate(todayISO(), 'full')}
            </p>
          </div>

          <Link to="/penyewaan/baru" className={buttonClass('primary', 'sm', 'hidden sm:inline-flex')}>
            <Plus className="size-4" />
            Penyewaan Baru
          </Link>

          <div className="flex items-center gap-2.5 border-l border-cream-200 pl-2 sm:pl-4">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-ink-800">{user?.nama}</p>
              <p className="text-[10px] font-medium text-ink-400">{user?.peran}</p>
            </div>
            <Avatar name={user?.nama} size="sm" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
        <footer className="mt-12 flex flex-col items-center justify-between gap-1 border-t border-cream-200 pt-5 text-[11px] text-ink-400 sm:flex-row">
          <p>© 2026 {APP.name}. Sistem internal persewaan alat camping.</p>
          <p>
            v{APP.version} · {USE_MOCK ? 'Mode demo lokal' : 'Data tersimpan di Google Sheets'}
          </p>
        </footer>
      </main>
    </div>
  )
}
