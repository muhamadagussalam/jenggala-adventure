import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownToLine,
  BarChart3,
  CalendarRange,
  ClipboardList,
  Coins,
  PieChart as PieIcon,
  TriangleAlert,
} from 'lucide-react'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  PageLoader,
  StatCard,
  StatusBadge,
  Table,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { STATUS_BAYAR_TONE, STATUS_SEWA_TONE } from '../lib/constants'
import {
  addDaysISO,
  downloadFile,
  endOfMonthISO,
  formatDate,
  iso,
  percent,
  rupiah,
  startOfMonthISO,
  toCSV,
  todayISO,
} from '../lib/format'
import {
  categoryRevenue,
  monthlyRevenue,
  penaltiesInRange,
  rentalsInRange,
  revenueInRange,
  summarizeItems,
  topItems,
} from '../lib/rental'

const PIE_COLORS = ['#2E5C40', '#4F8A63', '#96C2A3', '#D3A24A', '#8B998D', '#E2B968']

const PRESETS = [
  { key: 'bulan', label: 'Bulan ini' },
  { key: 'lalu', label: 'Bulan lalu' },
  { key: 'tiga', label: '3 bulan' },
  { key: 'tahun', label: 'Tahun ini' },
  { key: 'custom', label: 'Kustom' },
]

function presetRange(key) {
  const today = todayISO()
  if (key === 'lalu') {
    const prev = addDaysISO(startOfMonthISO(), -1)
    return { start: startOfMonthISO(prev), end: endOfMonthISO(prev) }
  }
  if (key === 'tiga') {
    const d = new Date()
    return {
      start: iso(new Date(d.getFullYear(), d.getMonth() - 2, 1)),
      end: today,
    }
  }
  if (key === 'tahun') {
    const year = new Date().getFullYear()
    return { start: `${year}-01-01`, end: today }
  }
  return { start: startOfMonthISO(today), end: endOfMonthISO(today) }
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-cream-200 bg-white px-3 py-2 shadow-card">
      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-0.5 text-sm font-extrabold text-forest-800">
          {entry.name}: {rupiah(entry.value)}
        </p>
      ))}
    </div>
  )
}

const compactRupiah = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)} jt`
  if (value >= 1000) return `${Math.round(value / 1000)} rb`
  return String(value)
}

export default function Laporan() {
  const { data, loading, error, refresh } = useData()
  const toast = useToast()

  const [preset, setPreset] = useState('bulan')
  const [range, setRange] = useState(() => presetRange('bulan'))

  const choosePreset = (key) => {
    setPreset(key)
    if (key !== 'custom') setRange(presetRange(key))
  }

  const rentals = useMemo(
    () => (data ? rentalsInRange(data, range.start, range.end) : []),
    [data, range],
  )
  const validRentals = rentals.filter((row) => row.status !== 'Dibatalkan')
  const revenue = data ? revenueInRange(data, range.start, range.end) : 0
  const penalties = data ? penaltiesInRange(data, range.start, range.end) : 0
  const trend = useMemo(() => (data ? monthlyRevenue(data, 6) : []), [data])
  const categories = useMemo(
    () => (data ? categoryRevenue(data, range.start, range.end) : []),
    [data, range],
  )
  const popular = useMemo(() => (data ? topItems(data, 5) : []), [data])

  if (loading && !data) return <PageLoader label="Menyusun laporan…" />

  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Laporan" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const average = validRentals.length ? Math.round(revenue / validRentals.length) : 0
  const totalUnits = validRentals.reduce(
    (sum, row) => sum + row.items.reduce((qty, item) => qty + (Number(item.jumlah) || 0), 0),
    0,
  )
  const paidCount = validRentals.filter((row) => row.paymentLabel === 'Lunas').length

  const exportCSV = () => {
    const headers = [
      'Kode',
      'Tanggal Sewa',
      'Tanggal Kembali',
      'Pelanggan',
      'Barang',
      'Total',
      'Dibayar',
      'Sisa',
      'Status Sewa',
      'Status Bayar',
    ]
    const rows = rentals.map((row) => [
      row.id_sewa,
      formatDate(row.tgl_sewa, 'numeric'),
      formatDate(row.tgl_kembali_rencana, 'numeric'),
      row.pelanggan?.nama || '',
      summarizeItems(row.items, 99),
      row.total,
      row.paid,
      row.remaining,
      row.displayStatus,
      row.paymentLabel,
    ])
    downloadFile(
      `laporan-jenggala-${range.start}-${range.end}.csv`,
      toCSV(rows, headers),
      'text/csv;charset=utf-8',
    )
    toast.success('Laporan CSV berhasil diunduh.')
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Laporan"
        description="Rekap pendapatan, transaksi, dan denda untuk periode yang Anda pilih."
        actions={
          <Button onClick={exportCSV} disabled={!rentals.length}>
            <ArrowDownToLine className="size-4" />
            Export CSV
          </Button>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-xl bg-cream-200/70 p-1">
            {PRESETS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => choosePreset(item.key)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  preset === item.key
                    ? 'bg-white text-forest-900 shadow-sm'
                    : 'text-ink-500 hover:text-ink-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_1fr] sm:items-end lg:w-auto">
            <Field label="Dari tanggal">
              <Input
                type="date"
                value={range.start}
                onChange={(event) => {
                  setPreset('custom')
                  setRange((current) => ({ ...current, start: event.target.value }))
                }}
              />
            </Field>
            <Field label="Sampai tanggal">
              <Input
                type="date"
                value={range.end}
                min={range.start}
                onChange={(event) => {
                  setPreset('custom')
                  setRange((current) => ({ ...current, end: event.target.value }))
                }}
              />
            </Field>
          </div>
        </div>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-ink-400">
          <CalendarRange className="size-3.5" />
          {formatDate(range.start, 'long')} — {formatDate(range.end, 'long')}
        </p>
      </Card>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pendapatan"
          value={rupiah(revenue)}
          hint={`${paidCount} transaksi lunas`}
          icon={Coins}
        />
        <StatCard
          label="Transaksi"
          value={validRentals.length}
          hint={`${totalUnits} unit barang disewa`}
          icon={ClipboardList}
          tone="sky"
        />
        <StatCard
          label="Total Denda"
          value={rupiah(penalties)}
          hint="Keterlambatan & kerusakan"
          icon={TriangleAlert}
          tone="gold"
          hintTone={penalties ? 'danger' : undefined}
        />
        <StatCard
          label="Rata-rata / Transaksi"
          value={rupiah(average)}
          hint="Nilai sewa bersih"
          icon={BarChart3}
          tone="forest"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <CardHeader
            title="Tren Pendapatan"
            subtitle="Enam bulan terakhir berdasarkan pembayaran masuk"
            action={<BarChart3 className="size-4 text-ink-300" />}
          />
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F6F3E8' }} />
                <Bar dataKey="value" name="Pendapatan" fill="#2E5C40" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Pendapatan per Kategori"
            subtitle="Berdasarkan nilai sewa pada periode ini"
            action={<PieIcon className="size-4 text-ink-300" />}
          />
          {categories.length ? (
            <>
              <div className="mt-2 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="value"
                      nameKey="kategori"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={2}
                    >
                      {categories.map((entry, index) => (
                        <Cell key={entry.kategori} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => rupiah(value)}
                      contentStyle={{ borderRadius: 12, borderColor: '#EDE8D6', fontSize: 12 }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      wrapperStyle={{ fontSize: 11, color: '#5A6B5E' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5 border-t border-cream-100 pt-3">
                {categories.map((row) => (
                  <div key={row.kategori} className="flex items-center justify-between text-xs">
                    <span className="text-ink-500">{row.kategori}</span>
                    <span className="font-semibold text-ink-800">
                      {rupiah(row.value)} <span className="text-ink-400">({percent(row.percent)})</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={PieIcon} title="Belum ada data" className="mt-4 py-10" />
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.5fr]">
        <Card className="p-5">
          <CardHeader title="Barang Terpopuler" subtitle="Sepanjang riwayat transaksi" />
          <div className="mt-3 divide-y divide-cream-100">
            {popular.map((row, index) => (
              <div key={row.barang.id_barang} className="flex items-center gap-3 py-3">
                <span className="w-4 text-[11px] font-bold text-ink-300">{index + 1}</span>
                <ProductImage barang={row.barang} className="size-9" rounded="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-ink-800">{row.barang.nama_barang}</p>
                  <p className="text-[10px] text-ink-400">{row.barang.kategori}</p>
                </div>
                <span className="text-xs font-bold text-ink-700">{row.qty} unit</span>
              </div>
            ))}
            {!popular.length && (
              <p className="py-8 text-center text-xs text-ink-400">Belum ada penyewaan.</p>
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-cream-200 p-4">
            <div>
              <h3 className="text-base font-bold text-ink-900">Rincian transaksi</h3>
              <p className="text-xs text-ink-500">
                {rentals.length} transaksi pada {formatDate(range.start, 'short')} –{' '}
                {formatDate(range.end, 'short')}
              </p>
            </div>
            <Badge tone="neutral">{rupiah(validRentals.reduce((sum, row) => sum + row.total, 0))}</Badge>
          </div>

          {rentals.length ? (
            <Table minWidth="min-w-[760px]">
              <thead>
                <tr>
                  <TH>Kode</TH>
                  <TH>Pelanggan</TH>
                  <TH>Tanggal</TH>
                  <TH className="text-right">Total</TH>
                  <TH>Bayar</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Aksi</TH>
                </tr>
              </thead>
              <tbody>
                {rentals.map((row) => (
                  <tr key={row.id_sewa} className="transition hover:bg-cream-50/60">
                    <TD className="text-xs font-extrabold text-forest-700">{row.id_sewa}</TD>
                    <TD>
                      <p className="text-xs font-bold text-ink-800">{row.pelanggan?.nama || '—'}</p>
                      <p className="text-[10px] text-ink-400">{summarizeItems(row.items, 2)}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-ink-500">
                      {formatDate(row.tgl_sewa)}
                    </TD>
                    <TD className="whitespace-nowrap text-right text-xs font-bold text-ink-800">
                      {rupiah(row.total)}
                    </TD>
                    <TD>
                      <Badge tone={STATUS_BAYAR_TONE[row.paymentLabel] || 'neutral'}>
                        {row.paymentLabel}
                      </Badge>
                    </TD>
                    <TD>
                      <StatusBadge
                        status={row.displayStatus}
                        tone={STATUS_SEWA_TONE[row.displayStatus] || 'neutral'}
                      />
                    </TD>
                    <TD className="text-right">
                      <Link to={`/penyewaan/${row.id_sewa}`} className={buttonClass('ghost', 'sm')}>
                        Detail
                      </Link>
                    </TD>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Tidak ada transaksi"
              description="Tidak ada penyewaan pada periode yang dipilih. Coba ubah rentang tanggal."
              className="m-4"
            />
          )}
        </Card>
      </div>
    </div>
  )
}
