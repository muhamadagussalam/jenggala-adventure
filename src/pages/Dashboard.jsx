import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  ClipboardList,
  Coins,
  Package,
  PackageCheck,
  Plus,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Avatar,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  PageLoader,
  ProgressBar,
  StatCard,
  StatusBadge,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { STATUS_SEWA_TONE } from '../lib/constants'
import { formatDate, percent, rupiah } from '../lib/format'
import {
  allRentals,
  monthlyRevenue,
  rentalWithMeta,
  summarizeItems,
  todayStats,
  topItems,
} from '../lib/rental'
import { Link as RouterLink } from 'react-router-dom'

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-cream-200 bg-white px-3 py-2 shadow-card">
      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-0.5 text-sm font-extrabold text-forest-800">{rupiah(payload[0].value)}</p>
    </div>
  )
}

const compactRupiah = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)} jt`
  if (value >= 1000) return `${Math.round(value / 1000)} rb`
  return String(value)
}

const QUICK_ACTIONS = [
  { to: '/penyewaan/baru', label: 'Buat Penyewaan', icon: Plus },
  { to: '/ketersediaan', label: 'Cek Ketersediaan', icon: CalendarCheck },
  { to: '/pembayaran', label: 'Catat Pembayaran', icon: Wallet },
  { to: '/pengembalian', label: 'Proses Pengembalian', icon: PackageCheck },
]

function ActivityRow({ rental }) {
  return (
    <RouterLink
      to={`/penyewaan/${rental.id_sewa}`}
      className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-cream-50"
    >
      <Avatar name={rental.pelanggan?.nama} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-ink-800">{rental.pelanggan?.nama || 'Pelanggan'}</p>
        <p className="truncate text-[10px] text-ink-400">
          {rental.id_sewa} · {summarizeItems(rental.items, 2)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <StatusBadge
          status={rental.displayStatus}
          tone={STATUS_SEWA_TONE[rental.displayStatus] || 'neutral'}
        />
        <p className="mt-1 text-[10px] font-medium text-ink-400">
          {formatDate(rental.tgl_kembali_rencana)}
        </p>
      </div>
    </RouterLink>
  )
}

export default function Dashboard() {
  const { data, loading, error, refresh } = useData()

  if (loading && !data) return <PageLoader label="Menyusun ringkasan hari ini…" />

  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Dashboard" description="Ringkasan operasional Jenggala Adventure." />
        <Alert tone="danger" title="Gagal memuat data">
          {error || 'Data belum tersedia.'}
        </Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const stats = todayStats(data)
  const revenue = monthlyRevenue(data, 6)
  const top = topItems(data, 5)
  const rentals = allRentals(data)
  const active = rentals.filter((row) => row.status === 'Aktif')
  const due = active
    .filter((row) => String(row.tgl_kembali_rencana) <= stats.today)
    .sort((a, b) => String(a.tgl_kembali_rencana).localeCompare(String(b.tgl_kembali_rencana)))
  const keluar = stats.rentalsToday
    .map((row) => rentalWithMeta(data, row))
    .filter(Boolean)
  const totalRevenue = revenue.reduce((sum, row) => sum + row.value, 0)

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Dashboard"
        description="Ringkasan operasional Jenggala Adventure hari ini — stok, penyewaan, dan pendapatan."
        actions={
          <Link to="/penyewaan/baru" className={buttonClass('primary')}>
            <Plus className="size-4" />
            Penyewaan Baru
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Penyewaan Hari Ini"
          value={stats.rentalsToday.length}
          hint={`${stats.activeCount} transaksi sedang aktif`}
          icon={ClipboardList}
        />
        <StatCard
          label="Barang Sedang Disewa"
          value={stats.activeUnits}
          hint={`Dari ${(data.barang || []).reduce((sum, item) => sum + (Number(item.stok_total) || 0), 0)} unit stok`}
          icon={Package}
          tone="sky"
        />
        <StatCard
          label="Harus Dikembalikan"
          value={stats.dueToday.length}
          hint={stats.overdue.length ? `${stats.overdue.length} terlambat` : 'Semua sesuai jadwal'}
          hintTone={stats.overdue.length ? 'danger' : 'success'}
          icon={PackageCheck}
          tone="gold"
        />
        <StatCard
          label="Pendapatan Bulan Ini"
          value={rupiah(stats.monthIncome)}
          hint={formatDate(stats.today, 'month')}
          icon={Coins}
          tone="forest"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <CardHeader
            title="Grafik Pendapatan"
            subtitle={`6 bulan terakhir · total ${rupiah(totalRevenue)}`}
            action={
              <Link
                to="/laporan"
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
              >
                Lihat laporan <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F8A63" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#4F8A63" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE8D6" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#8B998D', fontWeight: 600 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#8B998D' }}
                  tickFormatter={compactRupiah}
                  width={54}
                />
                <Tooltip content={<RevenueTooltip />} cursor={{ stroke: '#C3DCC9', strokeWidth: 1 }} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#2E5C40"
                  strokeWidth={2.5}
                  fill="url(#revenueFill)"
                  activeDot={{ r: 4, fill: '#D3A24A', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Barang Paling Sering Disewa"
            subtitle="Berdasarkan jumlah unit"
            action={<BarChart3 className="size-4 text-ink-300" />}
          />
          <div className="mt-3 divide-y divide-cream-100">
            {top.map((row, index) => (
              <div key={row.barang.id_barang} className="flex items-center gap-3 py-3">
                <span className="w-4 text-[11px] font-bold text-ink-300">{index + 1}</span>
                <ProductImage barang={row.barang} className="size-10" rounded="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-ink-800">{row.barang.nama_barang}</p>
                  <ProgressBar value={row.percent} className="mt-1.5 h-1.5" />
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-bold text-ink-800">{row.qty} unit</p>
                  <p className="text-[10px] text-ink-400">{percent(row.percent)}</p>
                </div>
              </div>
            ))}
            {!top.length && (
              <p className="py-8 text-center text-xs text-ink-400">Belum ada data penyewaan.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Keluar Hari Ini"
            subtitle={`${keluar.length} transaksi dijadwalkan keluar`}
            action={
              <span className="rounded-full bg-forest-100 px-2.5 py-1 text-[10px] font-bold text-forest-700">
                {formatDate(stats.today)}
              </span>
            }
          />
          <div className="mt-3">
            {keluar.length ? (
              <div className="divide-y divide-cream-100">
                {keluar.map((rental) => (
                  <ActivityRow key={rental.id_sewa} rental={rental} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="Belum ada yang keluar hari ini"
                description="Transaksi baru yang Anda input akan muncul di sini."
                className="py-9"
              />
            )}
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Jatuh Tempo & Terlambat"
            subtitle={`${due.length} barang harus kembali`}
            action={
              stats.overdue.length ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-600 ring-1 ring-inset ring-red-200">
                  <TriangleAlert className="size-3" />
                  {stats.overdue.length} terlambat
                </span>
              ) : (
                <span className="rounded-full bg-forest-100 px-2.5 py-1 text-[10px] font-bold text-forest-700">
                  Aman
                </span>
              )
            }
          />
          <div className="mt-3">
            {due.length ? (
              <div className="divide-y divide-cream-100">
                {due.map((rental) => (
                  <ActivityRow key={rental.id_sewa} rental={rental} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={PackageCheck}
                title="Tidak ada pengembalian tertunda"
                description="Semua barang aktif masih dalam masa sewa."
                className="py-9"
              />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center gap-3 rounded-2xl border border-cream-200 bg-white p-4 shadow-card transition hover:border-forest-300 hover:bg-forest-50"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-forest-100 text-forest-700 transition group-hover:bg-forest-900 group-hover:text-cream-50">
              <Icon className="size-4" />
            </span>
            <span className="text-sm font-bold text-ink-800">{label}</span>
            <ArrowRight className="ml-auto size-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-forest-600" />
          </Link>
        ))}
      </div>
    </div>
  )
}
