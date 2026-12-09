import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Package, Users } from 'lucide-react'
import { CalendarGrid } from '../components/Calendar'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  PageLoader,
  Select,
  StatusBadge,
  Table,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { STATUS_SEWA_TONE } from '../lib/constants'
import { addDaysISO, diffDays, formatDate, iso, rupiah, todayISO } from '../lib/format'
import {
  availableOnDay,
  availableQty,
  bookingsOnDay,
  displayStatus,
  getBarang,
} from '../lib/rental'

function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export default function Ketersediaan() {
  const { data, loading, error, refresh } = useData()
  const [selectedId, setSelectedId] = useState('')
  const [month, setMonth] = useState(() => startOfMonth())
  const [selectedDay, setSelectedDay] = useState(() => todayISO())
  const [range, setRange] = useState(() => ({ start: todayISO(), end: addDaysISO(todayISO(), 2) }))

  const barangOptions = useMemo(
    () => (data?.barang || []).filter((item) => item.aktif !== false),
    [data],
  )

  useEffect(() => {
    if (!selectedId && barangOptions.length) setSelectedId(barangOptions[0].id_barang)
  }, [barangOptions, selectedId])

  if (loading && !data) return <PageLoader label="Menghitung ketersediaan…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Ketersediaan Barang" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const barang = getBarang(data, selectedId)
  const stock = Number(barang?.stok_total) || 0
  const bookings = selectedId ? bookingsOnDay(data, selectedId, selectedDay) : []
  const available = selectedId ? availableOnDay(data, selectedId, selectedDay) : 0

  const dayInfo = (date) => {
    if (!barang) return { label: '' }
    const day = iso(date)
    const free = availableOnDay(data, selectedId, day)
    if (stock === 0) {
      return { className: 'border-cream-200 bg-cream-50', label: 'Habis', labelClass: 'text-ink-400' }
    }
    const ratio = free / stock
    if (free === 0) {
      return {
        className: 'border-red-200 bg-red-50 hover:border-red-300',
        label: `0/${stock}`,
        labelClass: 'text-red-600',
      }
    }
    if (ratio <= 0.34) {
      return {
        className: 'border-amber-200 bg-amber-50 hover:border-amber-300',
        label: `${free}/${stock}`,
        labelClass: 'text-amber-700',
      }
    }
    return {
      className: 'border-forest-200 bg-forest-50 hover:border-forest-300',
      label: `${free}/${stock}`,
      labelClass: 'text-forest-700',
    }
  }

  const rangeStart = range.start || todayISO()
  const rangeEnd = !range.end || range.end <= rangeStart ? addDaysISO(rangeStart, 1) : range.end
  const rangeRows = barangOptions
    .map((item) => {
      const total = Number(item.stok_total) || 0
      const booked = Math.max(0, total - availableQty(data, item.id_barang, rangeStart, rangeEnd))
      const free = Math.max(0, total - booked)
      return { item, total, booked, free }
    })
    .sort((a, b) => a.free - b.free || a.item.nama_barang.localeCompare(b.item.nama_barang))

  const goToday = () => {
    const now = new Date()
    setMonth(startOfMonth(now))
    setSelectedDay(todayISO())
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Ketersediaan Barang"
        description="Lihat sisa unit per tanggal dan cegah bentrok jadwal sebelum menerima pesanan."
        actions={
          <Link to="/penyewaan/baru" className={buttonClass('primary')}>
            <CalendarDays className="size-4" />
            Buat Penyewaan
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <Field label="Pilih barang" className="w-full sm:max-w-xs">
              <Select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                {barangOptions.map((item) => (
                  <option key={item.id_barang} value={item.id_barang}>
                    {item.nama_barang} — {item.kategori}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-center gap-2 text-xs text-ink-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-forest-400" /> Tersedia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-400" /> Terbatas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-red-400" /> Penuh
              </span>
            </div>
          </div>

          <div className="mt-5">
            <CalendarGrid
              month={month}
              onPrev={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
              onNext={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
              onToday={goToday}
              dayInfo={dayInfo}
              selected={selectedDay}
              onSelect={setSelectedDay}
            />
          </div>

          <p className="mt-3 text-[11px] leading-5 text-ink-400">
            Angka di dalam tanggal adalah sisa unit yang bisa disewa. Tanggal kembali dihitung sebagai
            hari barang sudah tersedia lagi (sewa 5→7 = 2 hari, kembali tanggal 7).
          </p>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <CardHeader
              title={formatDate(selectedDay, 'full')}
              subtitle="Rincian pemakaian barang pada tanggal ini"
              action={
                <Badge tone={available === 0 ? 'danger' : available / stock <= 0.34 ? 'warning' : 'success'} dot>
                  {available} / {stock} tersedia
                </Badge>
              }
            />

            <div className="mt-4">
              {bookings.length ? (
                <div className="divide-y divide-cream-100">
                  {bookings.map(({ sewa, qty, pelanggan }) => (
                    <Link
                      key={sewa.id_sewa}
                      to={`/penyewaan/${sewa.id_sewa}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-cream-50"
                    >
                      <Avatar name={pelanggan?.nama} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-ink-800">{pelanggan?.nama || 'Pelanggan'}</p>
                        <p className="text-[10px] text-ink-400">
                          {sewa.id_sewa} · {formatDate(sewa.tgl_sewa)} – {formatDate(sewa.tgl_kembali_rencana)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-bold text-ink-800">×{qty}</p>
                        <StatusBadge
                          status={displayStatus(sewa)}
                          tone={STATUS_SEWA_TONE[displayStatus(sewa)] || 'neutral'}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-forest-200 bg-forest-50/60 px-4 py-8 text-center">
                  <CheckCircle2 className="size-6 text-forest-500" />
                  <p className="mt-2 text-xs font-bold text-forest-800">Semua stok tersedia</p>
                  <p className="text-[11px] text-forest-600">Tidak ada transaksi aktif pada tanggal ini.</p>
                </div>
              )}
            </div>
          </Card>

          {barang && (
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <ProductImage barang={barang} className="size-16" rounded="rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink-900">{barang.nama_barang}</p>
                  <p className="text-xs text-ink-400">
                    {barang.kategori} · {barang.id_barang}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-forest-800">
                    {rupiah(barang.harga_per_hari)} <span className="text-[10px] font-medium text-ink-400">/ hari</span>
                  </p>
                </div>
                <Badge tone="neutral">{stock} unit</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-cream-100 pt-3 text-center">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Stok</p>
                  <p className="text-base font-extrabold text-ink-800">{stock}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Dipakai</p>
                  <p className="text-base font-extrabold text-amber-600">
                    {bookings.reduce((sum, row) => sum + row.qty, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Tersedia</p>
                  <p className="text-base font-extrabold text-forest-600">{available}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Card className="mt-5 p-5">
        <CardHeader
          title="Cek ketersediaan rentang tanggal"
          subtitle="Sebelum menjanjikan barang ke pelanggan, pastikan sisa unit mencukupi."
          action={<Users className="size-4 text-ink-300" />}
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Tanggal sewa">
            <Input
              type="date"
              value={range.start}
              onChange={(event) => setRange((current) => ({ ...current, start: event.target.value }))}
            />
          </Field>
          <Field label="Tanggal kembali">
            <Input
              type="date"
              value={range.end}
              min={range.start}
              onChange={(event) => setRange((current) => ({ ...current, end: event.target.value }))}
            />
          </Field>
          <div className="flex h-10 items-center justify-center rounded-xl bg-forest-50 px-4 text-xs font-bold text-forest-800">
            {Math.max(1, diffDays(rangeStart, rangeEnd))} hari sewa
          </div>
        </div>

        <div className="mt-4">
          {rangeRows.length ? (
            <Table minWidth="min-w-[620px]">
              <thead>
                <tr>
                  <TH>Barang</TH>
                  <TH>Kategori</TH>
                  <TH className="text-right">Stok</TH>
                  <TH className="text-right">Terpakai</TH>
                  <TH className="text-right">Tersedia</TH>
                  <TH>Status</TH>
                </tr>
              </thead>
              <tbody>
                {rangeRows.map(({ item, total, booked, free }) => {
                  const ratio = total ? free / total : 0
                  const tone = free === 0 ? 'danger' : ratio <= 0.34 ? 'warning' : 'success'
                  const label = free === 0 ? 'Penuh' : ratio <= 0.34 ? 'Terbatas' : 'Tersedia'
                  return (
                    <tr key={item.id_barang} className="transition hover:bg-cream-50/60">
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <ProductImage barang={item} className="size-9" rounded="rounded-lg" />
                          <span className="text-xs font-bold text-ink-800">{item.nama_barang}</span>
                        </div>
                      </TD>
                      <TD className="text-xs text-ink-500">{item.kategori}</TD>
                      <TD className="text-right text-sm font-semibold text-ink-700">{total}</TD>
                      <TD className="text-right text-sm font-semibold text-amber-600">{booked}</TD>
                      <TD className="text-right text-sm font-extrabold text-forest-700">{free}</TD>
                      <TD>
                        <Badge tone={tone} dot>
                          {label}
                        </Badge>
                      </TD>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          ) : (
            <EmptyState icon={Package} title="Belum ada barang aktif" description="Tambahkan barang terlebih dahulu." />
          )}
        </div>
      </Card>
    </div>
  )
}
