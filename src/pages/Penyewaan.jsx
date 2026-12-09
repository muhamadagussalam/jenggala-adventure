import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Plus,
  TriangleAlert,
} from 'lucide-react'
import {
  Alert,
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  PageLoader,
  SearchInput,
  StatCard,
  StatusBadge,
  Table,
  Tabs,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { STATUS_BAYAR_TONE, STATUS_SEWA_TONE } from '../lib/constants'
import { formatDate, rupiah } from '../lib/format'
import { allRentals, summarizeItems } from '../lib/rental'

export default function Penyewaan() {
  const { data, loading, error, refresh } = useData()
  const [tab, setTab] = useState('Semua')
  const [search, setSearch] = useState('')

  const rentals = useMemo(() => (data ? allRentals(data) : []), [data])

  const counts = useMemo(
    () => ({
      Semua: rentals.length,
      Aktif: rentals.filter((row) => row.status === 'Aktif').length,
      Terlambat: rentals.filter((row) => row.displayStatus === 'Terlambat').length,
      Selesai: rentals.filter((row) => row.status === 'Selesai').length,
      Dibatalkan: rentals.filter((row) => row.status === 'Dibatalkan').length,
    }),
    [rentals],
  )

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return rentals.filter((row) => {
      if (tab === 'Aktif' && row.status !== 'Aktif') return false
      if (tab === 'Terlambat' && row.displayStatus !== 'Terlambat') return false
      if (tab === 'Selesai' && row.status !== 'Selesai') return false
      if (tab === 'Dibatalkan' && row.status !== 'Dibatalkan') return false
      if (!keyword) return true
      return `${row.id_sewa} ${row.pelanggan?.nama || ''} ${row.pelanggan?.no_whatsapp || ''}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [rentals, tab, search])

  if (loading && !data) return <PageLoader label="Memuat daftar penyewaan…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Daftar Penyewaan" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Daftar Penyewaan"
        description="Semua transaksi sewa, status, dan sisa pembayarannya dalam satu tabel."
        actions={
          <Link to="/penyewaan/baru" className={buttonClass('primary')}>
            <Plus className="size-4" />
            Penyewaan Baru
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Transaksi" value={counts.Semua} hint="Seluruh riwayat" icon={ClipboardList} />
        <StatCard
          label="Sedang Aktif"
          value={counts.Aktif}
          hint={counts.Terlambat ? `${counts.Terlambat} terlambat` : 'Semua sesuai jadwal'}
          icon={ClipboardList}
          tone="sky"
          hintTone={counts.Terlambat ? 'danger' : 'success'}
        />
        <StatCard
          label="Terlambat"
          value={counts.Terlambat}
          hint="Melewati tanggal kembali"
          icon={TriangleAlert}
          tone="rose"
          hintTone={counts.Terlambat ? 'danger' : undefined}
        />
        <StatCard
          label="Selesai"
          value={counts.Selesai}
          hint="Barang sudah kembali"
          icon={CheckCircle2}
          tone="forest"
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { key: 'Semua', label: 'Semua', count: counts.Semua },
              { key: 'Aktif', label: 'Aktif', count: counts.Aktif },
              { key: 'Terlambat', label: 'Terlambat', count: counts.Terlambat },
              { key: 'Selesai', label: 'Selesai', count: counts.Selesai },
              { key: 'Dibatalkan', label: 'Dibatalkan', count: counts.Dibatalkan },
            ]}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari kode atau nama pelanggan…"
            className="lg:w-72"
          />
        </div>

        {filtered.length ? (
          <Table minWidth="min-w-[980px]">
            <thead>
              <tr>
                <TH>Kode</TH>
                <TH>Pelanggan</TH>
                <TH>Tanggal Sewa</TH>
                <TH>Tanggal Kembali</TH>
                <TH>Barang</TH>
                <TH className="text-right">Total</TH>
                <TH>Bayar</TH>
                <TH>Status</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rental) => (
                <tr key={rental.id_sewa} className="transition hover:bg-cream-50/60">
                  <TD>
                    <Link
                      to={`/penyewaan/${rental.id_sewa}`}
                      className="text-xs font-extrabold text-forest-700 hover:text-forest-900"
                    >
                      {rental.id_sewa}
                    </Link>
                    <p className="mt-0.5 text-[10px] text-ink-400">{rental.days} hari</p>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={rental.pelanggan?.nama} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink-800">{rental.pelanggan?.nama}</p>
                        <p className="text-[10px] text-ink-400">{rental.pelanggan?.no_whatsapp}</p>
                      </div>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap text-xs text-ink-600">{formatDate(rental.tgl_sewa)}</TD>
                  <TD className="whitespace-nowrap text-xs text-ink-600">
                    {formatDate(rental.tgl_kembali_rencana)}
                    {rental.overdue && <Badge tone="danger" className="ml-1.5">Lewat</Badge>}
                  </TD>
                  <TD className="max-w-[220px]">
                    <p className="truncate text-xs text-ink-600">{summarizeItems(rental.items, 2)}</p>
                  </TD>
                  <TD className="whitespace-nowrap text-right text-xs font-bold text-ink-800">
                    {rupiah(rental.total)}
                  </TD>
                  <TD>
                    <Badge tone={STATUS_BAYAR_TONE[rental.paymentLabel] || 'neutral'}>{rental.paymentLabel}</Badge>
                  </TD>
                  <TD>
                    <StatusBadge
                      status={rental.displayStatus}
                      tone={STATUS_SEWA_TONE[rental.displayStatus] || 'neutral'}
                    />
                  </TD>
                  <TD className="text-right">
                    <Link
                      to={`/penyewaan/${rental.id_sewa}`}
                      className={buttonClass('secondary', 'sm')}
                    >
                      Detail <ArrowRight className="size-3.5" />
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
            description="Belum ada penyewaan yang cocok dengan filter ini."
            action={
              <Link to="/penyewaan/baru" className={buttonClass('primary')}>
                <Plus className="size-4" /> Buat Penyewaan
              </Link>
            }
            className="m-4"
          />
        )}

        <div className="flex items-center justify-between border-t border-cream-200 px-4 py-3 text-[11px] text-ink-400">
          <span>Menampilkan {filtered.length} transaksi</span>
          <span>Total nilai aktif: {rupiah(rentals.filter((r) => r.status === 'Aktif').reduce((sum, r) => sum + r.total, 0))}</span>
        </div>
      </Card>
    </div>
  )
}
