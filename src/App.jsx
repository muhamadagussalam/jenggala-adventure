import { lazy, useLayoutEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import Layout from './components/Layout'
import { buttonClass } from './components/ui'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ToastProvider } from './context/ToastContext'
import Login from './pages/Login'
import NotFound from './pages/NotFound'

const Barang = lazy(() => import('./pages/Barang'))
const BarangForm = lazy(() => import('./pages/BarangForm'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Ketersediaan = lazy(() => import('./pages/Ketersediaan'))
const Laporan = lazy(() => import('./pages/Laporan'))
const Pelanggan = lazy(() => import('./pages/Pelanggan'))
const Pembayaran = lazy(() => import('./pages/Pembayaran'))
const Pengaturan = lazy(() => import('./pages/Pengaturan'))
const Pengembalian = lazy(() => import('./pages/Pengembalian'))
const Pengguna = lazy(() => import('./pages/Pengguna'))
const Penyewaan = lazy(() => import('./pages/Penyewaan'))
const SewaDetail = lazy(() => import('./pages/SewaDetail'))
const SewaForm = lazy(() => import('./pages/SewaForm'))

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

function RoleRoute({ roles, children }) {
  const { user } = useAuth()
  if (!roles.includes(user?.peran)) return <AccessDenied />
  return children
}

function AccessDenied() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-red-50 text-red-500 ring-1 ring-inset ring-red-200">
        <LockKeyhole className="size-7" />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.25em] text-ink-400">Akses dibatasi</p>
      <h1 className="mt-2 text-2xl font-extrabold text-ink-900">Halaman ini khusus pengguna tertentu</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        Peran akun Anda tidak memiliki izin untuk membuka menu ini. Hubungi Pemilik jika memerlukan
        akses.
      </p>
      <Link to="/" className={buttonClass('primary', 'md', 'mt-6')}>
        Kembali ke Dashboard
      </Link>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [pathname])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <DataProvider>
                  <Layout />
                </DataProvider>
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="ketersediaan" element={<Ketersediaan />} />
            <Route path="penyewaan" element={<Penyewaan />} />
            <Route path="penyewaan/baru" element={<SewaForm />} />
            <Route path="penyewaan/:id" element={<SewaDetail />} />
            <Route path="pengembalian" element={<Pengembalian />} />
            <Route path="barang" element={<Barang />} />
            <Route
              path="barang/tambah"
              element={
                <RoleRoute roles={['Pemilik', 'Admin']}>
                  <BarangForm />
                </RoleRoute>
              }
            />
            <Route
              path="barang/:id/edit"
              element={
                <RoleRoute roles={['Pemilik', 'Admin']}>
                  <BarangForm />
                </RoleRoute>
              }
            />
            <Route path="pelanggan" element={<Pelanggan />} />
            <Route path="pembayaran" element={<Pembayaran />} />
            <Route
              path="laporan"
              element={
                <RoleRoute roles={['Pemilik', 'Admin']}>
                  <Laporan />
                </RoleRoute>
              }
            />
            <Route
              path="pengguna"
              element={
                <RoleRoute roles={['Pemilik']}>
                  <Pengguna />
                </RoleRoute>
              }
            />
            <Route
              path="pengaturan"
              element={
                <RoleRoute roles={['Pemilik', 'Admin']}>
                  <Pengaturan />
                </RoleRoute>
              }
            />
            <Route path="*" element={<NotFound embedded />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
