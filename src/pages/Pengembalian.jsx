import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  Undo2,
  Wallet,
} from 'lucide-react'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  PageLoader,
  SearchInput,
  Select,
  StatusBadge,
  Switch,
  Table,
  TD,
  TH,
  Textarea,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { KONDISI_KEMBALI, KONDISI_TONE, METODE_BAYAR, STATUS_SEWA_TONE } from '../lib/constants'
import { diffDays, formatDate, rupiah, todayISO } from '../lib/format'
import {
  allRentals,
  getPelanggan,
  getSettings,
  summarizeItems,
} from '../lib/rental'

export default function Pengembalian() {
  const { data, loading, error, refresh, createPengembalian } = useData()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('id') || ''

  const [search, setSearch] = useState('')
  const [tglKembali, setTglKembali] = useState(() => todayISO())
  const [conditions, setConditions] = useState({})
  const [catatan, setCatatan] = useState('')
  const [bayarDenda, setBayarDenda] = useState(true)
  const [metode, setMetode] = useState('Tunai')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const rentals = useMemo(() => (data ? allRentals(data) : []), [data])
  const activeRentals = rentals.filter((rental) => rental.status === 'Aktif')
  const rental = rentals.find((row) => row.id_sewa === selectedId) || null

  useEffect(() => {
    if (!rental) return
    const next = {}
    rental.items.forEach((item) => {
      next[item.id_barang] = { kondisi: 'Baik', denda: '' }
    })
    setConditions(next)
    setTglKembali(todayISO())
    setCatatan('')
    setBayarDenda(true)
    setMetode('Tunai')
  }, [rental?.id_sewa])

  if (loading && !data) return <PageLoader label="Memuat data pengembalian…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Pengembalian Barang" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const settings = getSettings(data)
  const filteredActive = activeRentals.filter((row) => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return true
    return `${row.id_sewa} ${row.pelanggan?.nama || ''} ${row.pelanggan?.no_whatsapp || ''}`
      .toLowerCase()
      .includes(keyword)
  })

  const totalQty = rental ? rental.items.reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0) : 0
  const lateDays = rental ? Math.max(0, diffDays(rental.tgl_kembali_rencana, tglKembali)) : 0
  const lateFee = lateDays * (Number(settings.denda_per_hari) || 0) * totalQty
  const damage = Object.values(conditions).reduce(
    (sum, item) => sum + (Number(item.denda) || 0),
    0,
  )
  const totalDenda = lateFee + damage

  const setCondition = (idBarang, field, value) => {
    setConditions((current) => ({
      ...current,
      [idBarang]: {
        ...(current[idBarang] || { kondisi: 'Baik', denda: '' }),
        [field]: value,
        ...(field === 'kondisi' && value === 'Baik' ? { denda: '' } : {}),
      },
    }))
  }

  const chooseRental = (id) => {
    setResult(null)
    setSearchParams({ id })
  }

  const clearSelection = () => {
    setResult(null)
    setSearchParams({})
  }

  const submit = async () => {
    if (!rental) return
    if (!tglKembali) {
      toast.error('Tanggal kembali wajib diisi.')
      return
    }
    setSubmitting(true)
    try {
      const items = rental.items.map((item) => ({
        id_barang: item.id_barang,
        jumlah: item.jumlah,
        kondisi: conditions[item.id_barang]?.kondisi || 'Baik',
        denda: Number(conditions[item.id_barang]?.denda) || 0,
      }))
      const response = await createPengembalian({
        id_sewa: rental.id_sewa,
        tgl_kembali: tglKembali,
        items,
        catatan,
        bayarDenda,
        metode,
      })
      setResult(response)
      toast.success(`Pengembalian ${rental.id_sewa} berhasil dicatat.`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const history = (data.pengembalian || [])
    .map((row) => {
      const sewa = (data.sewa || []).find((item) => item.id_sewa === row.id_sewa)
      return {
        ...row,
        pelanggan: sewa ? getPelanggan(data, sewa.id_pelanggan) : null,
        sewa,
      }
    })
    .sort((a, b) => String(b.tgl_kembali).localeCompare(String(a.tgl_kembali)))
    .slice(0, 10)

  if (result) {
    const items = rental?.items || []
    return (
      <div className="animate-fade-in">
        <PageHeader title="Pengembalian Barang" eyebrow="Selesai" />
        <div className="mx-auto max-w-xl">
          <Card className="p-6 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-forest-100 text-forest-700">
              <CheckCircle2 className="size-8" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-ink-900">Pengembalian dicatat</h2>
            <p className="mt-1 text-sm text-ink-500">
              Transaksi {rental?.id_sewa} sudah ditandai selesai. Stok kembali tersedia untuk tanggal
              berikutnya.
            </p>

            <div className="mt-5 space-y-2 rounded-xl bg-cream-50 p-4 text-left">
              <div className="flex items-center justify-between text-sm">
                <span className="text-xs text-ink-400">Denda keterlambatan ({result.lateDays ?? lateDays} hari)</span>
                <span className="font-semibold text-ink-800">{rupiah(result.lateFee ?? lateFee)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-xs text-ink-400">Kerusakan / kehilangan</span>
                <span className="font-semibold text-ink-800">{rupiah(result.damage ?? damage)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-cream-200 pt-2">
                <span className="text-xs font-semibold text-ink-600">Total denda</span>
                <span className="text-lg font-extrabold text-ink-900">{rupiah(result.denda ?? totalDenda)}</span>
              </div>
              {(result.denda ?? totalDenda) > 0 && (
                <p className="text-[11px] text-ink-400">
                  {bayarDenda
                    ? 'Denda sudah dicatat sebagai pembayaran.'
                    : 'Denda belum dibayar — bisa dicatat dari halaman detail transaksi.'}
                </p>
              )}
            </div>

            {items.length > 0 && (
              <p className="mt-3 text-[11px] text-ink-400">
                {items.map((item) => item.barang?.nama_barang).join(', ')}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link to={`/penyewaan/${rental.id_sewa}`} className={buttonClass('primary')}>
                Lihat Detail Transaksi
              </Link>
              <button type="button" onClick={clearSelection} className={buttonClass('secondary')}>
                Proses Pengembalian Lain
              </button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Pengembalian Barang"
        description="Catat kondisi barang yang kembali, hitung denda keterlambatan atau kerusakan secara otomatis."
        actions={
          rental && (
            <button type="button" onClick={clearSelection} className={buttonClass('secondary')}>
              <ArrowLeft className="size-4" />
              Pilih Transaksi Lain
            </button>
          )
        }
      />

      {!rental ? (
        <>
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-cream-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-ink-900">Transaksi aktif</h3>
                <p className="text-xs text-ink-500">Pilih transaksi yang barangnya sedang kembali.</p>
              </div>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Cari kode atau nama pelanggan…"
                className="sm:w-72"
              />
            </div>

            {filteredActive.length ? (
              <Table minWidth="min-w-[820px]">
                <thead>
                  <tr>
                    <TH>Kode</TH>
                    <TH>Pelanggan</TH>
                    <TH>Tanggal Sewa</TH>
                    <TH>Jatuh Tempo</TH>
                    <TH>Barang</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Aksi</TH>
                  </tr>
                </thead>
                <tbody>
                  {filteredActive.map((row) => (
                    <tr key={row.id_sewa} className="transition hover:bg-cream-50/60">
                      <TD className="text-xs font-extrabold text-forest-700">{row.id_sewa}</TD>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.pelanggan?.nama} size="sm" />
                          <div>
                            <p className="text-xs font-bold text-ink-800">{row.pelanggan?.nama}</p>
                            <p className="text-[10px] text-ink-400">{row.pelanggan?.no_whatsapp}</p>
                          </div>
                        </div>
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-ink-600">{formatDate(row.tgl_sewa)}</TD>
                      <TD className="whitespace-nowrap text-xs text-ink-600">
                        {formatDate(row.tgl_kembali_rencana)}
                      </TD>
                      <TD className="max-w-[220px]">
                        <p className="truncate text-xs text-ink-600">{summarizeItems(row.items, 2)}</p>
                      </TD>
                      <TD>
                        <StatusBadge
                          status={row.displayStatus}
                          tone={STATUS_SEWA_TONE[row.displayStatus] || 'neutral'}
                        />
                      </TD>
                      <TD className="text-right">
                        <Button size="sm" onClick={() => chooseRental(row.id_sewa)}>
                          <PackageCheck className="size-3.5" />
                          Proses
                        </Button>
                      </TD>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState
                icon={PackageCheck}
                title="Tidak ada transaksi aktif"
                description={
                  search
                    ? 'Tidak ada transaksi yang cocok dengan pencarian.'
                    : 'Semua barang sudah kembali. Pengembalian berikutnya akan muncul di sini.'
                }
                className="m-4"
              />
            )}
          </Card>

          <Card className="mt-5 overflow-hidden">
            <div className="border-b border-cream-200 p-4">
              <h3 className="text-base font-bold text-ink-900">Riwayat pengembalian terakhir</h3>
              <p className="text-xs text-ink-500">Kondisi dan denda yang tercatat sebelumnya.</p>
            </div>
            {history.length ? (
              <Table minWidth="min-w-[720px]">
                <thead>
                  <tr>
                    <TH>Tanggal</TH>
                    <TH>Transaksi</TH>
                    <TH>Pelanggan</TH>
                    <TH>Kondisi</TH>
                    <TH className="text-right">Denda</TH>
                    <TH className="text-right">Aksi</TH>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.id_kembali} className="transition hover:bg-cream-50/60">
                      <TD className="whitespace-nowrap text-xs text-ink-600">
                        {formatDate(row.tgl_kembali)}
                      </TD>
                      <TD className="text-xs font-bold text-forest-700">{row.id_sewa}</TD>
                      <TD className="text-xs text-ink-600">{row.pelanggan?.nama || '—'}</TD>
                      <TD>
                        <Badge tone={KONDISI_TONE[row.kondisi] || 'success'}>{row.kondisi}</Badge>
                      </TD>
                      <TD className="text-right text-xs font-bold text-ink-800">{rupiah(row.denda)}</TD>
                      <TD className="text-right">
                        <Link
                          to={`/penyewaan/${row.id_sewa}`}
                          className={buttonClass('ghost', 'sm')}
                        >
                          Detail
                        </Link>
                      </TD>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState icon={Undo2} title="Belum ada riwayat" className="m-4 py-8" />
            )}
          </Card>
        </>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 bg-cream-50 px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={rental.pelanggan?.nama} />
                  <div>
                    <p className="text-sm font-bold text-ink-900">{rental.pelanggan?.nama}</p>
                    <p className="text-xs text-ink-400">
                      {rental.id_sewa} · {rental.pelanggan?.no_whatsapp}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  status={rental.displayStatus}
                  tone={STATUS_SEWA_TONE[rental.displayStatus] || 'neutral'}
                />
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-3">
                <Field label="Tanggal sewa">
                  <p className="text-sm font-bold text-ink-800">{formatDate(rental.tgl_sewa)}</p>
                </Field>
                <Field label="Jatuh tempo">
                  <p className="text-sm font-bold text-ink-800">
                    {formatDate(rental.tgl_kembali_rencana)}
                  </p>
                </Field>
                <Field label="Tanggal kembali aktual" required>
                  <Input
                    type="date"
                    value={tglKembali}
                    min={rental.tgl_sewa}
                    onChange={(event) => setTglKembali(event.target.value)}
                  />
                </Field>
              </div>

              <div className="border-t border-cream-200 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ink-900">Kondisi barang</h3>
                  <Badge tone="neutral">{totalQty} unit</Badge>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-sm">
                    <thead>
                      <tr className="border-b border-cream-200 text-left text-[10px] font-bold uppercase tracking-wider text-ink-400">
                        <th className="py-2.5 pr-3">Barang</th>
                        <th className="px-3 py-2.5 text-right">Jumlah</th>
                        <th className="px-3 py-2.5">Kondisi saat kembali</th>
                        <th className="py-2.5 pl-3 text-right">Biaya kerusakan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rental.items.map((item) => {
                        const current = conditions[item.id_barang] || { kondisi: 'Baik', denda: '' }
                        const hasDamage = ['Rusak Ringan', 'Rusak Berat', 'Hilang'].includes(current.kondisi)
                        return (
                          <tr key={item.id_barang} className="border-b border-cream-100">
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2.5">
                                <ProductImage barang={item.barang} className="size-9" rounded="rounded-lg" />
                                <div>
                                  <p className="text-xs font-bold text-ink-800">{item.barang?.nama_barang}</p>
                                  <p className="text-[10px] text-ink-400">{item.barang?.kategori}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right text-xs font-semibold text-ink-600">
                              ×{item.jumlah}
                            </td>
                            <td className="px-3 py-3">
                              <Select
                                value={current.kondisi}
                                onChange={(event) =>
                                  setCondition(item.id_barang, 'kondisi', event.target.value)
                                }
                                className="min-w-[150px] py-2 text-xs"
                              >
                                {KONDISI_KEMBALI.map((kondisi) => (
                                  <option key={kondisi} value={kondisi}>
                                    {kondisi}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="py-3 pl-3 text-right">
                              {hasDamage ? (
                                <input
                                  type="number"
                                  min="0"
                                  value={current.denda}
                                  onChange={(event) =>
                                    setCondition(item.id_barang, 'denda', event.target.value)
                                  }
                                  placeholder="0"
                                  className="w-28 rounded-lg border border-cream-300 px-2 py-1.5 text-right text-xs font-semibold text-ink-800 focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-100"
                                />
                              ) : (
                                <span className="text-xs text-ink-300">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {rental.displayStatus === 'Terlambat' && (
                  <Alert tone="danger" title={`Terlambat ${lateDays} hari`} className="mt-4">
                    Denda keterlambatan dihitung otomatis: {lateDays} hari × {totalQty} item ×{' '}
                    {rupiah(settings.denda_per_hari)} = <span className="font-bold">{rupiah(lateFee)}</span>.
                  </Alert>
                )}
                {rental.displayStatus !== 'Terlambat' && lateDays === 0 && (
                  <p className="mt-3 text-[11px] text-forest-600">
                    Dikembalikan sesuai jadwal — tidak ada denda keterlambatan.
                  </p>
                )}
              </div>
            </Card>

            <Card className="p-5">
              <CardHeader title="Catatan pengembalian" subtitle="Opsional — kondisi khusus atau kesepakatan." />
              <Textarea
                value={catatan}
                onChange={(event) => setCatatan(event.target.value)}
                placeholder="mis. Satu matras sobek kecil, penyewa sepakat ganti biaya perbaikan."
                className="mt-4"
              />
            </Card>
          </div>

          <div>
            <Card className="p-5 lg:sticky lg:top-24">
              <CardHeader title="Ringkasan Denda" subtitle="Dihitung otomatis oleh sistem" />

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-ink-400">Denda keterlambatan</span>
                  <span className="text-sm font-semibold text-ink-800">{rupiah(lateFee)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-ink-400">Kerusakan / kehilangan</span>
                  <span className="text-sm font-semibold text-ink-800">{rupiah(damage)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-cream-200 pt-2">
                  <span className="text-xs font-semibold text-ink-600">Total denda</span>
                  <span className="text-2xl font-extrabold text-ink-900">{rupiah(totalDenda)}</span>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-cream-200 bg-cream-50 p-4">
                <Switch
                  checked={bayarDenda}
                  onChange={setBayarDenda}
                  label="Catat pembayaran denda"
                  description="Tunai/transfer saat barang diambil."
                />
                {bayarDenda && totalDenda > 0 && (
                  <Field label="Metode pembayaran denda" className="mt-3">
                    <Select value={metode} onChange={(event) => setMetode(event.target.value)}>
                      {METODE_BAYAR.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
              </div>

              <Button className="mt-4 w-full" size="lg" onClick={submit} disabled={submitting}>
                <PackageCheck className="size-4" />
                {submitting ? 'Menyimpan…' : 'Simpan Pengembalian'}
              </Button>

              <div className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-ink-400">
                <Wallet className="mt-0.5 size-3.5 shrink-0" />
                <p>
                  Setelah disimpan, status transaksi menjadi Selesai dan stok otomatis tersedia untuk
                  tanggal berikutnya. Jaminan pelanggan dapat dikembalikan.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
