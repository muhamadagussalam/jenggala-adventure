import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownLeft,
  CircleDollarSign,
  Coins,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  PageLoader,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Table,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { METODE_BAYAR, STATUS_BAYAR_TONE, STATUS_SEWA_TONE } from '../lib/constants'
import {
  endOfMonthISO,
  formatDate,
  rupiah,
  startOfMonthISO,
  todayISO,
} from '../lib/format'
import { allRentals, paymentsInRange } from '../lib/rental'

export default function Pembayaran() {
  const { data, loading, error, refresh, save } = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [formSewaId, setFormSewaId] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('Transfer')
  const [date, setDate] = useState(() => todayISO())
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const rentals = useMemo(() => (data ? allRentals(data) : []), [data])
  const outstanding = useMemo(
    () =>
      rentals
        .filter((row) => row.status !== 'Dibatalkan' && row.remaining > 0)
        .sort((a, b) => String(a.tgl_sewa).localeCompare(String(b.tgl_sewa))),
    [rentals],
  )

  const paymentRows = useMemo(() => {
    const rows = (data?.pembayaran || []).map((payment) => {
      const rental = rentals.find((row) => row.id_sewa === payment.id_sewa) || null
      return {
        ...payment,
        rental,
        pelanggan: rental?.pelanggan || null,
      }
    })
    rows.sort((a, b) => {
      const dateCompare = String(b.tgl_bayar).localeCompare(String(a.tgl_bayar))
      if (dateCompare !== 0) return dateCompare
      return String(b.id_bayar).localeCompare(String(a.id_bayar))
    })
    return rows
  }, [data, rentals])

  const filteredPayments = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return paymentRows
    return paymentRows.filter((row) =>
      `${row.id_bayar} ${row.id_sewa} ${row.pelanggan?.nama || ''} ${row.metode} ${row.catatan || ''}`
        .toLowerCase()
        .includes(keyword),
    )
  }, [paymentRows, search])

  if (loading && !data) return <PageLoader label="Memuat data pembayaran…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Data Pembayaran" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const monthIncome = paymentsInRange(data, startOfMonthISO(), endOfMonthISO()).reduce(
    (sum, row) => sum + (Number(row.jumlah) || 0),
    0,
  )
  const totalReceived = paymentRows.reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
  const totalOutstanding = outstanding.reduce((sum, row) => sum + row.remaining, 0)
  const paidInvoices = rentals.filter(
    (row) => row.status !== 'Dibatalkan' && row.total > 0 && row.remaining === 0,
  ).length

  const selectedRental = rentals.find((row) => row.id_sewa === formSewaId) || null

  const openModal = (rental) => {
    const target = rental || outstanding[0] || null
    setFormSewaId(target?.id_sewa || '')
    setAmount(target ? String(target.remaining) : '')
    setMethod('Transfer')
    setDate(todayISO())
    setNote('')
    setModalOpen(true)
  }

  const changeInvoice = (id) => {
    setFormSewaId(id)
    const target = rentals.find((row) => row.id_sewa === id)
    setAmount(target ? String(target.remaining) : '')
  }

  const submit = async () => {
    if (!selectedRental) {
      toast.error('Pilih transaksi yang akan dibayar.')
      return
    }
    const value = Number(amount) || 0
    if (value <= 0) {
      toast.error('Jumlah pembayaran harus lebih dari 0.')
      return
    }
    setSaving(true)
    try {
      await save('pembayaran', {
        id_sewa: selectedRental.id_sewa,
        metode: method,
        jumlah: Math.min(value, selectedRental.remaining),
        tgl_bayar: date,
        catatan: note || 'Pembayaran sewa',
      })
      toast.success('Pembayaran berhasil dicatat.')
      setModalOpen(false)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Data Pembayaran"
        description="Catat pembayaran transfer, tunai, atau QRIS dan pantau tagihan yang belum lunas."
        actions={
          <Button onClick={() => openModal(null)} disabled={!outstanding.length}>
            <Wallet className="size-4" />
            Catat Pembayaran
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pemasukan Bulan Ini"
          value={rupiah(monthIncome)}
          hint={formatDate(todayISO(), 'month')}
          icon={Coins}
        />
        <StatCard
          label="Total Diterima"
          value={rupiah(totalReceived)}
          hint={`${paymentRows.length} pembayaran tercatat`}
          icon={ArrowDownLeft}
          tone="sky"
        />
        <StatCard
          label="Belum Terbayar"
          value={rupiah(totalOutstanding)}
          hint={`${outstanding.length} tagihan terbuka`}
          icon={CircleDollarSign}
          tone="rose"
          hintTone={outstanding.length ? 'danger' : 'success'}
        />
        <StatCard
          label="Tagihan Lunas"
          value={paidInvoices}
          hint="Transaksi dengan pembayaran penuh"
          icon={ReceiptText}
          tone="gold"
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-ink-900">Tagihan belum lunas</h3>
            <p className="text-xs text-ink-500">Sisa pembayaran dari transaksi yang masih berjalan.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openModal(null)} disabled={!outstanding.length}>
            <Wallet className="size-3.5" /> Catat Pembayaran
          </Button>
        </div>

        {outstanding.length ? (
          <Table minWidth="min-w-[860px]">
            <thead>
              <tr>
                <TH>Kode</TH>
                <TH>Pelanggan</TH>
                <TH>Tanggal</TH>
                <TH className="text-right">Total</TH>
                <TH className="text-right">Dibayar</TH>
                <TH className="text-right">Sisa</TH>
                <TH>Status</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {outstanding.map((row) => (
                <tr key={row.id_sewa} className="transition hover:bg-cream-50/60">
                  <TD>
                    <Link to={`/penyewaan/${row.id_sewa}`} className="text-xs font-extrabold text-forest-700">
                      {row.id_sewa}
                    </Link>
                  </TD>
                  <TD className="text-xs font-semibold text-ink-700">{row.pelanggan?.nama}</TD>
                  <TD className="whitespace-nowrap text-xs text-ink-500">{formatDate(row.tgl_sewa)}</TD>
                  <TD className="text-right text-xs font-semibold text-ink-800">{rupiah(row.total)}</TD>
                  <TD className="text-right text-xs text-forest-700">{rupiah(row.paid)}</TD>
                  <TD className="text-right text-xs font-extrabold text-red-600">{rupiah(row.remaining)}</TD>
                  <TD>
                    <Badge tone={STATUS_BAYAR_TONE[row.paymentLabel] || 'neutral'}>{row.paymentLabel}</Badge>
                  </TD>
                  <TD className="text-right">
                    <Button size="sm" onClick={() => openModal(row)}>
                      Catat
                    </Button>
                  </TD>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="Semua tagihan lunas"
            description="Tidak ada sisa pembayaran pada transaksi aktif."
            className="m-4"
          />
        )}
      </Card>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-ink-900">Riwayat pembayaran</h3>
            <p className="text-xs text-ink-500">Seluruh pembayaran sewa dan denda.</p>
          </div>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari kode, nama, atau metode…"
            className="sm:w-72"
          />
        </div>

        {filteredPayments.length ? (
          <Table minWidth="min-w-[860px]">
            <thead>
              <tr>
                <TH>ID</TH>
                <TH>Tanggal</TH>
                <TH>Transaksi</TH>
                <TH>Pelanggan</TH>
                <TH>Metode</TH>
                <TH>Catatan</TH>
                <TH className="text-right">Jumlah</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((row) => (
                <tr key={row.id_bayar} className="transition hover:bg-cream-50/60">
                  <TD className="text-[10px] font-bold text-ink-400">{row.id_bayar}</TD>
                  <TD className="whitespace-nowrap text-xs text-ink-600">{formatDate(row.tgl_bayar)}</TD>
                  <TD>
                    <Link to={`/penyewaan/${row.id_sewa}`} className="text-xs font-bold text-forest-700">
                      {row.id_sewa}
                    </Link>
                  </TD>
                  <TD className="text-xs text-ink-600">{row.pelanggan?.nama || '—'}</TD>
                  <TD>
                    <Badge tone="neutral">{row.metode}</Badge>
                  </TD>
                  <TD className="max-w-[200px]">
                    <p className="truncate text-xs text-ink-500">
                      {row.catatan?.toLowerCase().includes('denda') ? (
                        <Badge tone="warning">Denda</Badge>
                      ) : (
                        row.catatan || '—'
                      )}
                    </p>
                  </TD>
                  <TD className="text-right text-xs font-extrabold text-ink-900">{rupiah(row.jumlah)}</TD>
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
            icon={ReceiptText}
            title="Belum ada pembayaran"
            description="Pembayaran yang Anda catat akan muncul di sini."
            className="m-4"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 px-4 py-3 text-[11px] text-ink-400">
          <span>{filteredPayments.length} pembayaran ditampilkan</span>
          <span>Total: {rupiah(filteredPayments.reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0))}</span>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Pembayaran"
        subtitle="Pembayaran akan mengurangi sisa tagihan transaksi."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={submit} disabled={saving || !selectedRental}>
              {saving ? 'Menyimpan…' : 'Simpan Pembayaran'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Transaksi" required>
            <Select value={formSewaId} onChange={(event) => changeInvoice(event.target.value)}>
              {outstanding.map((row) => (
                <option key={row.id_sewa} value={row.id_sewa}>
                  {row.id_sewa} — {row.pelanggan?.nama} — sisa {rupiah(row.remaining)}
                </option>
              ))}
            </Select>
          </Field>

          {selectedRental && (
            <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-600">
                  {selectedRental.pelanggan?.nama}
                </span>
                <StatusBadge
                  status={selectedRental.displayStatus}
                  tone={STATUS_SEWA_TONE[selectedRental.displayStatus] || 'neutral'}
                />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-ink-400">Total</p>
                  <p className="text-sm font-bold text-ink-800">{rupiah(selectedRental.total)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-ink-400">Dibayar</p>
                  <p className="text-sm font-bold text-forest-700">{rupiah(selectedRental.paid)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-ink-400">Sisa</p>
                  <p className="text-sm font-extrabold text-red-600">{rupiah(selectedRental.remaining)}</p>
                </div>
              </div>
            </div>
          )}

          <Field label="Jumlah dibayar" required>
            <Input
              type="number"
              min="0"
              max={selectedRental?.remaining || 0}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Metode">
              <Select value={method} onChange={(event) => setMethod(event.target.value)}>
                {METODE_BAYAR.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tanggal bayar">
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
          </div>

          <Field label="Catatan">
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="mis. Pelunasan transfer BCA"
            />
          </Field>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAmount(String(selectedRental?.remaining || ''))}
            >
              Isi sisa tagihan
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setAmount('')}>
              Kosongkan
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
