import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MessageCircle,
  PackageCheck,
  Printer,
  ReceiptText,
  TriangleAlert,
  Wallet,
  XCircle,
} from 'lucide-react'
import { LogoMark } from '../components/Logo'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  PageLoader,
  Select,
  StatusBadge,
  buttonClass,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import {
  KONDISI_TONE,
  METODE_BAYAR,
  STATUS_BAYAR_TONE,
  STATUS_SEWA_TONE,
} from '../lib/constants'
import { formatDate, rupiah, todayISO } from '../lib/format'
import {
  allRentals,
  getBarang,
  getSettings,
  lateDaysOf,
  lateFeeOf,
  paymentsOf,
  returnOf,
  whatsappHref,
} from '../lib/rental'

function parseKondisi(value) {
  try {
    const parsed = JSON.parse(value || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function SewaDetail() {
  const { id } = useParams()
  const { data, loading, error, refresh, save } = useData()
  const { user } = useAuth()
  const toast = useToast()

  const [payOpen, setPayOpen] = useState(false)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('Transfer')
  const [payDate, setPayDate] = useState(todayISO())
  const [payNote, setPayNote] = useState('')
  const [savingPay, setSavingPay] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const rental = useMemo(
    () => (data ? allRentals(data).find((row) => row.id_sewa === id) : null),
    [data, id],
  )
  const settings = getSettings(data)
  const returnRow = data && id ? returnOf(data, id) : null
  const returnItems = parseKondisi(returnRow?.detail_kondisi)

  if (loading && !data) return <PageLoader label="Memuat detail penyewaan…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Detail Penyewaan" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  if (!rental) {
    return (
      <div>
        <PageHeader title="Detail Penyewaan" />
        <EmptyState
          icon={ReceiptText}
          title="Transaksi tidak ditemukan"
          description="Kode transaksi tidak ada atau sudah dihapus."
          action={
            <Link to="/penyewaan" className={buttonClass('primary')}>
              Kembali ke Daftar Penyewaan
            </Link>
          }
        />
      </div>
    )
  }

  const payments = paymentsOf(data, rental.id_sewa)
  const canCancel = ['Pemilik', 'Admin'].includes(user?.peran) && rental.status === 'Aktif'
  const overdue = rental.displayStatus === 'Terlambat'
  const lateDays = rental.status === 'Aktif' ? lateDaysOf(rental) : 0
  const estLateFee = rental.status === 'Aktif' ? lateFeeOf(rental, data) : 0
  const totalQty = rental.items.reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0)

  const openPay = () => {
    setPayAmount(String(rental.remaining || ''))
    setPayMethod('Transfer')
    setPayDate(todayISO())
    setPayNote('')
    setPayOpen(true)
  }

  const submitPayment = async () => {
    const amount = Number(payAmount) || 0
    if (amount <= 0) {
      toast.error('Jumlah pembayaran harus lebih dari 0.')
      return
    }
    setSavingPay(true)
    try {
      await save('pembayaran', {
        id_sewa: rental.id_sewa,
        metode: payMethod,
        jumlah: Math.min(amount, rental.remaining || amount),
        tgl_bayar: payDate,
        catatan: payNote || 'Pembayaran sewa',
      })
      toast.success('Pembayaran dicatat.')
      setPayOpen(false)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingPay(false)
    }
  }

  const cancelRental = async () => {
    setCancelling(true)
    try {
      await save('sewa', { id_sewa: rental.id_sewa, status: 'Dibatalkan' })
      toast.success('Transaksi dibatalkan.')
      setCancelOpen(false)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setCancelling(false)
    }
  }

  const waHref = whatsappHref({
    sewa: rental,
    pelanggan: rental.pelanggan,
    items: rental.items,
    settings,
    total: rental.total,
  })

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Transaksi"
        title={rental.id_sewa}
        description={`Dibuat ${formatDate(rental.tgl_sewa, 'long')} oleh ${
          data.pengguna?.find((row) => row.id_pengguna === rental.id_pengguna)?.nama || 'petugas'
        }.`}
        actions={
          <>
            <Link to="/penyewaan" className={buttonClass('secondary')}>
              <ArrowLeft className="size-4" />
              Kembali
            </Link>
            {rental.status === 'Aktif' && (
              <Link to={`/pengembalian?id=${rental.id_sewa}`} className={buttonClass('primary')}>
                <PackageCheck className="size-4" />
                Proses Pengembalian
              </Link>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="print-area overflow-hidden">
          <div className="bg-forest-900 px-6 py-5 text-cream-100">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <LogoMark className="size-12" inverse />
                <div>
                  <p className="text-lg font-extrabold leading-tight">{settings.nama_usaha}</p>
                  <p className="text-xs text-cream-200/70">{settings.alamat}</p>
                  <p className="text-xs text-cream-200/70">
                    {settings.telepon} · {settings.email}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-400">
                  Nota Penyewaan
                </p>
                <p className="text-2xl font-extrabold leading-tight">{rental.id_sewa}</p>
                <p className="text-xs text-cream-200/70">{formatDate(rental.tgl_sewa, 'long')}</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid gap-5 border-b border-cream-200 pb-5 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Pelanggan</p>
                <p className="mt-1 text-sm font-extrabold text-ink-900">{rental.pelanggan?.nama}</p>
                <p className="text-xs text-ink-500">{rental.pelanggan?.no_whatsapp}</p>
                <p className="mt-1 text-[11px] text-ink-400">
                  Jaminan: {rental.pelanggan?.jenis_jaminan || '—'}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Masa Sewa</p>
                <p className="mt-1 text-sm font-bold text-ink-800">
                  {formatDate(rental.tgl_sewa)} — {formatDate(rental.tgl_kembali_rencana)}
                </p>
                <p className="text-xs text-ink-500">
                  {rental.days} hari · {totalQty} unit barang
                </p>
                <div className="mt-1.5 flex sm:justify-end">
                  <StatusBadge
                    status={rental.displayStatus}
                    tone={STATUS_SEWA_TONE[rental.displayStatus] || 'neutral'}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-cream-200 text-left text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    <th className="py-2.5 pr-3">Barang</th>
                    <th className="px-3 py-2.5 text-right">Harga / hari</th>
                    <th className="px-3 py-2.5 text-right">Jumlah</th>
                    <th className="px-3 py-2.5 text-right">Hari</th>
                    <th className="py-2.5 pl-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {rental.items.map((item) => (
                    <tr key={item.id_detail} className="border-b border-cream-100">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <ProductImage barang={item.barang} className="size-9" rounded="rounded-lg" />
                          <div>
                            <p className="text-xs font-bold text-ink-800">{item.barang?.nama_barang}</p>
                            <p className="text-[10px] text-ink-400">{item.barang?.kategori}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-ink-600">
                        {rupiah(item.harga_per_hari)}
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-ink-600">×{item.jumlah}</td>
                      <td className="px-3 py-3 text-right text-xs text-ink-600">{rental.days}</td>
                      <td className="py-3 pl-3 text-right text-xs font-bold text-ink-800">
                        {rupiah((Number(item.harga_per_hari) || 0) * (Number(item.jumlah) || 0) * rental.days)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 ml-auto max-w-xs space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-xs text-ink-400">Total biaya</span>
                <span className="text-lg font-extrabold text-forest-800">{rupiah(rental.total)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-xs text-ink-400">Sudah dibayar</span>
                <span className="font-semibold text-ink-700">{rupiah(rental.paid)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-cream-200 pt-2 text-sm">
                <span className="text-xs font-semibold text-ink-600">Sisa</span>
                <span className="text-base font-extrabold text-ink-900">{rupiah(rental.remaining)}</span>
              </div>
              <div className="flex justify-end">
                <Badge tone={STATUS_BAYAR_TONE[rental.paymentLabel] || 'neutral'}>{rental.paymentLabel}</Badge>
              </div>
            </div>

            {payments.length > 0 && (
              <div className="mt-6 border-t border-cream-200 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Riwayat pembayaran</p>
                <div className="mt-2 space-y-1.5">
                  {payments.map((payment) => (
                    <div key={payment.id_bayar} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-ink-500">
                        {formatDate(payment.tgl_bayar)} · {payment.metode}
                        {payment.catatan?.toLowerCase().includes('denda') && (
                          <Badge tone="warning" className="ml-1.5">
                            Denda
                          </Badge>
                        )}
                      </span>
                      <span className="font-semibold text-ink-800">{rupiah(payment.jumlah)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rental.catatan && (
              <div className="mt-5 rounded-xl bg-cream-50 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Catatan</p>
                <p className="mt-1 text-xs leading-5 text-ink-600">{rental.catatan}</p>
              </div>
            )}

            <p className="mt-6 border-t border-cream-200 pt-4 text-[10px] leading-5 text-ink-400">
              Barang wajib dikembalikan sesuai tanggal. Keterlambatan dikenakan denda{' '}
              {rupiah(settings.denda_per_hari)} per item per hari. Kerusakan atau kehilangan menjadi
              tanggung jawab penyewa sesuai ketentuan usaha.
            </p>
          </div>
        </Card>

        <div className="space-y-4 no-print">
          <Card className="p-5">
            <CardHeader
              title="Status & Pembayaran"
              action={
                <StatusBadge
                  status={rental.displayStatus}
                  tone={STATUS_SEWA_TONE[rental.displayStatus] || 'neutral'}
                />
              }
            />

            {overdue && (
              <Alert tone="danger" title={`Terlambat ${lateDays} hari`} className="mt-4">
                Estimasi denda keterlambatan:{' '}
                <span className="font-bold">{rupiah(estLateFee)}</span> ({lateDays} hari ×{' '}
                {totalQty} item × {rupiah(settings.denda_per_hari)}).
              </Alert>
            )}

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-400">Total biaya</span>
                <span className="text-sm font-bold text-ink-800">{rupiah(rental.total)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-400">Dibayar</span>
                <span className="text-sm font-bold text-forest-700">{rupiah(rental.paid)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-cream-200 pt-2">
                <span className="text-xs font-semibold text-ink-600">Sisa</span>
                <span className="text-lg font-extrabold text-ink-900">{rupiah(rental.remaining)}</span>
              </div>
            </div>

            <Button
              className="mt-4 w-full"
              variant={rental.remaining > 0 ? 'primary' : 'secondary'}
              onClick={openPay}
              disabled={rental.remaining <= 0 || rental.status === 'Dibatalkan'}
            >
              <Wallet className="size-4" />
              {rental.remaining > 0 ? 'Catat Pembayaran' : 'Pembayaran Lunas'}
            </Button>

            {rental.remaining > 0 && rental.status === 'Aktif' && (
              <p className="mt-2 text-center text-[10px] text-ink-400">
                Kekurangan {rupiah(rental.remaining)} dari {rupiah(rental.total)}
              </p>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Tindakan" />
            <div className="mt-3 grid gap-2">
              {rental.status === 'Aktif' && (
                <Link to={`/pengembalian?id=${rental.id_sewa}`} className={buttonClass('primary', 'md', 'w-full')}>
                  <PackageCheck className="size-4" />
                  Proses Pengembalian
                </Link>
              )}
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className={buttonClass('secondary', 'md', 'w-full')}
              >
                <MessageCircle className="size-4" />
                Kirim Ringkasan WhatsApp
              </a>
              <Button variant="secondary" className="w-full" onClick={() => window.print()}>
                <Printer className="size-4" />
                Cetak / Simpan PDF
              </Button>
              {canCancel && (
                <Button
                  variant="danger-soft"
                  className="w-full"
                  onClick={() => setCancelOpen(true)}
                >
                  <XCircle className="size-4" />
                  Batalkan Transaksi
                </Button>
              )}
            </div>
          </Card>

          {returnRow && (
            <Card className="p-5">
              <CardHeader
                title="Riwayat Pengembalian"
                subtitle={`Dikembalikan ${formatDate(returnRow.tgl_kembali, 'long')}`}
                action={<Badge tone={KONDISI_TONE[returnRow.kondisi] || 'success'}>{returnRow.kondisi}</Badge>}
              />
              <div className="mt-3 space-y-2">
                {returnItems.map((item) => {
                  const barang = getBarang(data, item.id_barang)
                  return (
                    <div
                      key={item.id_barang}
                      className="flex items-center justify-between gap-3 rounded-lg bg-cream-50 px-3 py-2"
                    >
                      <div>
                        <p className="text-xs font-semibold text-ink-800">{barang?.nama_barang}</p>
                        <p className="text-[10px] text-ink-400">×{item.jumlah}</p>
                      </div>
                      <div className="text-right">
                        <Badge tone={KONDISI_TONE[item.kondisi] || 'success'}>{item.kondisi}</Badge>
                        {item.denda > 0 && (
                          <p className="mt-0.5 text-[10px] font-semibold text-red-600">
                            {rupiah(item.denda)}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
                <div className="flex items-center justify-between border-t border-cream-200 pt-2">
                  <span className="text-xs text-ink-400">Total denda</span>
                  <span className="text-sm font-extrabold text-ink-900">{rupiah(returnRow.denda)}</span>
                </div>
                {returnRow.catatan && (
                  <p className="text-[11px] leading-5 text-ink-500">{returnRow.catatan}</p>
                )}
              </div>
            </Card>
          )}

          {rental.status === 'Dibatalkan' && (
            <Alert tone="warning" title="Transaksi dibatalkan">
              <p className="mt-1 text-xs">
                Stok sudah dilepas dari jadwal. Riwayat transaksi tetap tersimpan untuk audit.
              </p>
            </Alert>
          )}
        </div>
      </div>

      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Catat Pembayaran"
        subtitle={`${rental.id_sewa} · ${rental.pelanggan?.nama}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayOpen(false)} disabled={savingPay}>
              Batal
            </Button>
            <Button onClick={submitPayment} disabled={savingPay}>
              {savingPay ? 'Menyimpan…' : 'Simpan Pembayaran'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-cream-50 p-3.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-400">Sisa pembayaran</span>
              <span className="font-extrabold text-ink-900">{rupiah(rental.remaining)}</span>
            </div>
          </div>
          <Field label="Jumlah dibayar" required>
            <Input
              type="number"
              min="0"
              max={rental.remaining}
              value={payAmount}
              onChange={(event) => setPayAmount(event.target.value)}
              autoFocus
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Metode">
              <Select value={payMethod} onChange={(event) => setPayMethod(event.target.value)}>
                {METODE_BAYAR.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tanggal bayar">
              <Input type="date" value={payDate} onChange={(event) => setPayDate(event.target.value)} />
            </Field>
          </div>
          <Field label="Catatan">
            <Input
              value={payNote}
              onChange={(event) => setPayNote(event.target.value)}
              placeholder="mis. Pelunasan tunai"
            />
          </Field>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPayAmount(String(rental.remaining))}>
              Isi sisa
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPayAmount('')}>
              Kosongkan
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancelRental}
        title="Batalkan transaksi?"
        message={`Transaksi ${rental.id_sewa} akan ditandai batal dan stoknya dilepas dari jadwal. Pembayaran yang sudah tercatat tidak otomatis dikembalikan.`}
        confirmLabel="Batalkan transaksi"
        loading={cancelling}
      />

      {overdue && (
        <div className="mt-4 flex items-start gap-2 text-[11px] text-red-600 no-print lg:hidden">
          <TriangleAlert className="mt-0.5 size-3.5" />
          <span>Transaksi ini melewati tanggal kembali. Proses pengembalian untuk menghitung denda.</span>
        </div>
      )}
    </div>
  )
}
