import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Wallet,
} from 'lucide-react'
import { Landscape } from '../components/Landscape'
import { Logo } from '../components/Logo'
import { Alert, Button, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { USE_MOCK } from '../lib/api'
import { DEMO_ACCOUNTS } from '../lib/seed'

const FITUR = [
  { Icon: CalendarCheck, title: 'Cek ketersediaan real-time', text: 'Cegah bentrok jadwal tanpa cek fisik.' },
  { Icon: Wallet, title: 'Denda dihitung otomatis', text: 'Keterlambatan dan kerusakan tercatat rapi.' },
  { Icon: BarChart3, title: 'Laporan pendapatan instan', text: 'Rekap harian dan bulanan dalam sekali klik.' },
]

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const from = location.state?.from || '/'

  if (isAuthenticated) return <Navigate to={from} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.')
      return
    }
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Gagal masuk. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (account) => {
    setUsername(account.username)
    setPassword(account.password)
    setError('')
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-forest-950 lg:block">
        <Landscape className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/70 to-forest-950/30" />
        <div className="relative z-10 flex h-full flex-col p-10 xl:p-14">
          <Logo dark />
          <div className="mt-auto max-w-lg pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold-400">
              Sistem Informasi Persewaan
            </p>
            <h2 className="mt-4 text-[38px] font-extrabold leading-[1.1] tracking-tight text-cream-50 xl:text-[44px]">
              Kelola penyewaan alat camping dengan mudah.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-cream-200/75">
              Satu tempat untuk stok, jadwal, transaksi, denda, dan laporan — tanpa cek buku manual.
            </p>

            <div className="mt-8 grid gap-3">
              {FITUR.map(({ Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-inset ring-white/10 backdrop-blur-sm">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-500/20 text-gold-300">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-cream-50">{title}</p>
                    <p className="text-xs text-cream-200/60">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6 border-t border-white/10 pt-5 text-[11px] font-medium text-cream-200/50">
            <span>© 2026 Jenggala Adventure</span>
            <span className="hidden xl:inline">UMKM mitra · STIKOM CKI</span>
          </div>
        </div>
      </section>

      <section className="relative flex min-h-screen flex-col bg-cream-100 px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-slide-up">
            <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-card sm:p-8">
              <span className="grid size-11 place-items-center rounded-xl bg-forest-100 text-forest-700">
                <LockKeyhole className="size-5" />
              </span>
              <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink-900">Masuk ke Akun</h1>
              <p className="mt-1 text-sm text-ink-500">
                Sistem internal untuk pemilik, admin, dan staf. Pelanggan tidak mengakses sistem.
              </p>

              {error && (
                <Alert tone="danger" className="mt-5">
                  {error}
                </Alert>
              )}

              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="Username" htmlFor="username" required>
                  <Input
                    id="username"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="mis. pemilik"
                  />
                </Field>

                <Field label="Password" htmlFor="password" required>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition hover:text-ink-700"
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </Field>

                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {loading ? 'Memeriksa…' : 'Masuk'}
                  {!loading && <ArrowRight className="size-4" />}
                </Button>
              </form>

              <p className="mt-4 text-center text-[11px] text-ink-400">
                {USE_MOCK
                  ? 'Mode demo lokal — data disimpan di browser, bukan di server.'
                  : 'Terhubung ke Google Sheets sebagai basis data.'}
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-cream-200 bg-cream-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Akun demo</p>
                <p className="text-[10px] text-ink-400">Klik untuk mengisi</p>
              </div>
              <div className="mt-2.5 grid gap-1.5">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.username}
                    type="button"
                    onClick={() => fillDemo(account)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-cream-200 bg-white px-3 py-2 text-left transition hover:border-forest-300 hover:bg-forest-50"
                  >
                    <span>
                      <span className="block text-xs font-bold text-ink-800">{account.peran}</span>
                      <span className="block text-[10px] text-ink-400">
                        {account.username} · {account.password}
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 text-ink-300" />
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-[11px] text-ink-400 lg:hidden">
              © 2026 Jenggala Adventure · Sistem internal persewaan
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
