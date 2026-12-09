import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Logo } from '../components/Logo'
import { buttonClass } from '../components/ui'

export default function NotFound({ embedded = false }) {
  return (
    <div
      className={
        embedded
          ? 'flex min-h-[60vh] flex-col items-center justify-center px-6 text-center'
          : 'flex min-h-screen flex-col items-center justify-center bg-cream-100 px-6 text-center'
      }
    >
      {!embedded && <Logo />}
      <span className="mt-10 grid size-16 place-items-center rounded-2xl bg-forest-100 text-forest-700">
        <Compass className="size-7" />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.25em] text-forest-600">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-ink-900">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        Jalur yang Anda buka tidak tersedia. Kembali ke dashboard untuk melanjutkan.
      </p>
      <Link to="/" className={buttonClass('primary', 'md', 'mt-6')}>
        Kembali ke Dashboard
      </Link>
    </div>
  )
}
