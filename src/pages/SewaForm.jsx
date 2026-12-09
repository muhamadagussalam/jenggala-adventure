import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Plus,
  ShoppingCart,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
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
  IconButton,
  Input,
  PageHeader,
  PageLoader,
  Select,
  Textarea,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { JAMINAN, METODE_BAYAR, STATUS_BAYAR_TONE } from '../lib/constants'
import { addDaysISO, diffDays, formatDate, rupiah, todayISO } from '../lib/format'
import {
  availableQty,
  getBarang,
  getPelanggan,
  getSettings,
} from '../lib/rental'

const BLANK_CUSTOMER = { nama: '', no_whatsapp: '', jenis_jaminan: 'KTP', catatan: '' }

export default function SewaForm() {
  const { data, loading, error, refresh, createSewa } = useData()
  const toast = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = useState('existing')
  const [idPelanggan, setIdPelanggan] = useState('')
  const [pelangganBaru, setPelangganBaru] = useState(BLANK_CUSTOMER)
  const [start, setStart] = useState(() => todayISO())
  const [end, setEnd] = useState(() => addDaysISO(todayISO(), 2))
  const [cart, setCart] = useState([])
  const [pickId, setPickId] = useState('')
  const [pickQty, setPickQty] = useState(1)
  const [catatan, setCatatan] = useState('')
  const [bayar, setBayar] = useState('')
  const [metode, setMetode] = useState('Transfer')
  const [submitting, setSubmitting] = useState(false)

  const pelangganList = data?.pelanggan || []
  const barangOptions = useMemo(
    () => (data?.barang || []).filter((item) => item.aktif !== false && Number(item.stok_total) > 0),
    [data],
  )

  useEffect(() => {
    if (!idPelanggan && pelangganList.length) setIdPelanggan(pelangganList[0].id_pelanggan)
  }, [pelangganList, idPelanggan])

  useEffect(() => {
    if (!pickId && barangOptions.length) setPickId(barangOptions[0].id_barang)
  }, [barangOptions, pickId])

  if (loading && !data) return <PageLoader label="Menyiapkan form penyewaan…" />

  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Penyewaan Baru" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const settings = getSettings(data)
  const days = Math.max(1, diffDays(start, end))
  const selectedCustomer = mode === 'existing' ? getPelanggan(data, idPelanggan) : null

  const availableFor = (idBarang) => availableQty(data, idBarang, start, end)
  const cartQty = (idBarang) => cart.find((item) => item.id_barang === idBarang)?.jumlah || 0
  const remainingFor = (idBarang) => Math.max(0, availableFor(idBarang) - cartQty(idBarang))

  const cartDetails = cart.map((item) => {
    const barang = getBarang(data, item.id_barang)
    const harga = Number(barang?.harga_per_hari) || 0
    return {
      ...item,
      barang,
      harga,
      subtotalHari: harga * item.jumlah,
      available: availableFor(item.id_barang),
    }
  })

  const subtotalPerDay = cartDetails.reduce((sum, item) => sum + item.subtotalHari, 0)
  const total = subtotalPerDay * days
  const bayarNum = Math.max(0, Number(bayar) || 0)
  const sisa = Math.max(0, total - bayarNum)
  const paymentLabel = total > 0 && bayarNum >= total ? 'Lunas' : bayarNum > 0 ? 'DP' : 'Belum Bayar'

  const issues = cartDetails.filter((item) => item.jumlah > item.available)
  const pickBarang = getBarang(data, pickId)
  const pickRemaining = pickBarang ? remainingFor(pickBarang.id_barang) : 0

  const changeStart = (value) => {
    setStart(value)
    if (!value) return
    if (!end || end <= value) setEnd(addDaysISO(value, 1))
  }

  const addItem = () => {
    if (!pickBarang) return
    const qty = Math.max(1, Math.floor(Number(pickQty) || 1))
    if (qty > pickRemaining) {
      toast.error(`Sisa stok ${pickBarang.nama_barang} hanya ${pickRemaining} unit untuk tanggal ini.`)
      return
    }
    setCart((current) => {
      const found = current.find((item) => item.id_barang === pickBarang.id_barang)
      if (found) {
        return current.map((item) =>
          item.id_barang === pickBarang.id_barang ? { ...item, jumlah: item.jumlah + qty } : item,
        )
      }
      return [...current, { id_barang: pickBarang.id_barang, jumlah: qty }]
    })
    setPickQty(1)
  }

  const updateQty = (idBarang, value) => {
    const max = availableFor(idBarang)
    const qty = Math.min(Math.max(0, Math.floor(Number(value) || 0)), max)
    if (qty <= 0) {
      setCart((current) => current.filter((item) => item.id_barang !== idBarang))
      return
    }
    setCart((current) =>
      current.map((item) => (item.id_barang === idBarang ? { ...item, jumlah: qty } : item)),
    )
  }

  const removeItem = (idBarang) => {
    setCart((current) => current.filter((item) => item.id_barang !== idBarang))
  }

  const submit = async () => {
    if (!cart.length) {
      toast.error('Pilih minimal satu barang yang disewa.')
      return
    }
    if (end <= start) {
      toast.error('Tanggal kembali harus setelah tanggal sewa.')
      return
    }
    if (mode === 'new' && (!pelangganBaru.nama.trim() || !pelangganBaru.no_whatsapp.trim())) {
      toast.error('Nama dan nomor WhatsApp pelanggan baru wajib diisi.')
      return
    }
    if (mode === 'existing' && !idPelanggan) {
      toast.error('Pilih pelanggan terlebih dahulu.')
      return
    }
    if (issues.length) {
      toast.error('Ada barang yang stoknya tidak mencukupi untuk tanggal ini.')
      return
    }

    setSubmitting(true)
    try {
      const result = await createSewa({
        id_pelanggan: mode === 'existing' ? idPelanggan : undefined,
        pelangganBaru: mode === 'new' ? { ...pelangganBaru } : undefined,
        tgl_sewa: start,
        tgl_kembali_rencana: end,
        items: cart.map((item) => ({ id_barang: item.id_barang, jumlah: item.jumlah })),
        catatan,
        pembayaran:
          bayarNum > 0
            ? { jumlah: Math.min(bayarNum, total), metode, tgl_bayar: start }
            : null,
      })
      toast.success(`Penyewaan ${result.id_sewa} berhasil dibuat.`)
      navigate(`/penyewaan/${result.id_sewa}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Transaksi Baru"
        title="Penyewaan Baru"
        description="Isi data pelanggan, tanggal sewa, dan barang. Sistem memvalidasi stok dan menghitung biaya otomatis."
        actions={
          <Link to="/penyewaan" className={buttonClass('secondary')}>
            <ArrowLeft className="size-4" />
            Kembali
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <CardHeader
              title="Data Pelanggan"
              subtitle="Pelanggan lama atau input pelanggan baru."
              action={
                <div className="inline-flex rounded-xl bg-cream-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('existing')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mode === 'existing' ? 'bg-white text-forest-900 shadow-sm' : 'text-ink-500'}`}
                  >
                    <Users className="size-3.5" /> Lama
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('new')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mode === 'new' ? 'bg-white text-forest-900 shadow-sm' : 'text-ink-500'}`}
                  >
                    <UserPlus className="size-3.5" /> Baru
                  </button>
                </div>
              }
            />

            {mode === 'existing' ? (
              <div className="mt-4 space-y-3">
                <Field label="Pilih pelanggan" required>
                  <Select value={idPelanggan} onChange={(event) => setIdPelanggan(event.target.value)}>
                    {pelangganList.map((item) => (
                      <option key={item.id_pelanggan} value={item.id_pelanggan}>
                        {item.nama} — {item.no_whatsapp}
                      </option>
                    ))}
                  </Select>
                </Field>
                {selectedCustomer && (
                  <div className="flex items-center gap-3 rounded-xl border border-cream-200 bg-cream-50 p-3">
                    <Avatar name={selectedCustomer.nama} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-ink-800">{selectedCustomer.nama}</p>
                      <p className="text-xs text-ink-400">
                        {selectedCustomer.no_whatsapp} · Jaminan {selectedCustomer.jenis_jaminan}
                      </p>
                    </div>
                    <Badge tone="neutral">{selectedCustomer.id_pelanggan}</Badge>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Nama pelanggan" required>
                  <Input
                    value={pelangganBaru.nama}
                    onChange={(event) => setPelangganBaru((current) => ({ ...current, nama: event.target.value }))}
                    placeholder="Nama lengkap"
                  />
                </Field>
                <Field label="No. WhatsApp" required>
                  <Input
                    value={pelangganBaru.no_whatsapp}
                    onChange={(event) =>
                      setPelangganBaru((current) => ({ ...current, no_whatsapp: event.target.value }))
                    }
                    placeholder="08xxxxxxxxxx"
                  />
                </Field>
                <Field label="Jenis jaminan" required>
                  <Select
                    value={pelangganBaru.jenis_jaminan}
                    onChange={(event) =>
                      setPelangganBaru((current) => ({ ...current, jenis_jaminan: event.target.value }))
                    }
                  >
                    {JAMINAN.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Catatan pelanggan">
                  <Input
                    value={pelangganBaru.catatan}
                    onChange={(event) =>
                      setPelangganBaru((current) => ({ ...current, catatan: event.target.value }))
                    }
                    placeholder="Opsional"
                  />
                </Field>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Waktu Sewa" subtitle="Tanggal kembali adalah hari barang dikembalikan." />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Tanggal sewa" required>
                <Input type="date" value={start} onChange={(event) => changeStart(event.target.value)} />
              </Field>
              <Field label="Tanggal kembali" required>
                <Input
                  type="date"
                  value={end}
                  min={start}
                  onChange={(event) => setEnd(event.target.value)}
                />
              </Field>
            </div>
            <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-forest-50 px-4 py-3 text-xs text-forest-800">
              <CalendarDays className="size-4 shrink-0" />
              <p>
                <span className="font-bold">{days} hari sewa</span> · {formatDate(start)} sampai{' '}
                {formatDate(end)}. Barang kembali pada tanggal {formatDate(end)}.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Barang yang Disewa"
              subtitle={`${cart.length} jenis barang dipilih`}
              action={<ShoppingCart className="size-4 text-ink-300" />}
            />

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label="Pilih barang" className="flex-1">
                <Select value={pickId} onChange={(event) => setPickId(event.target.value)}>
                  {barangOptions.map((item) => {
                    const remaining = Math.max(0, availableFor(item.id_barang) - cartQty(item.id_barang))
                    return (
                      <option key={item.id_barang} value={item.id_barang} disabled={remaining === 0}>
                        {item.nama_barang} · sisa {remaining} · {rupiah(item.harga_per_hari)}/hari
                      </option>
                    )
                  })}
                </Select>
              </Field>
              <Field label="Jumlah" className="w-full sm:w-24">
                <Input
                  type="number"
                  min="1"
                  max={Math.max(1, pickRemaining)}
                  value={pickQty}
                  onChange={(event) => setPickQty(event.target.value)}
                />
              </Field>
              <Button onClick={addItem} disabled={!pickBarang || pickRemaining === 0} className="sm:mb-0">
                <Plus className="size-4" /> Tambah
              </Button>
            </div>

            <div className="mt-4">
              {cartDetails.length ? (
                <div className="overflow-hidden rounded-xl border border-cream-200">
                  <table className="w-full min-w-[540px] text-sm">
                    <thead className="bg-cream-50">
                      <tr>
                        <th className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Barang
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Harga / hari
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Jumlah
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Subtotal / hari
                        </th>
                        <th className="w-10 px-3 py-2.5" />
                      </tr>
                    </thead>
                    <tbody>
                      {cartDetails.map((item) => (
                        <tr key={item.id_barang} className="border-t border-cream-100">
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <ProductImage barang={item.barang} className="size-9" rounded="rounded-lg" />
                              <div>
                                <p className="text-xs font-bold text-ink-800">{item.barang?.nama_barang}</p>
                                <p className="text-[10px] text-ink-400">
                                  Sisa {item.available} unit untuk tanggal ini
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-xs text-ink-600">
                            {rupiah(item.harga)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <input
                              type="number"
                              min="1"
                              max={item.available}
                              value={item.jumlah}
                              onChange={(event) => updateQty(item.id_barang, event.target.value)}
                              className="w-16 rounded-lg border border-cream-300 px-2 py-1 text-right text-xs font-semibold text-ink-800 focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-100"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right text-xs font-bold text-ink-800">
                            {rupiah(item.subtotalHari)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <IconButton
                              size="icon-sm"
                              className="text-red-500 hover:bg-red-50"
                              onClick={() => removeItem(item.id_barang)}
                              aria-label={`Hapus ${item.barang?.nama_barang}`}
                            >
                              <Trash2 className="size-3.5" />
                            </IconButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={ShoppingCart}
                  title="Belum ada barang dipilih"
                  description="Pilih barang, tentukan jumlah, lalu klik Tambah."
                  className="py-9"
                />
              )}
            </div>

            {issues.length > 0 && (
              <Alert tone="danger" title="Stok berubah" className="mt-4">
                <p className="mt-1 text-xs">
                  {issues.map((item) => item.barang?.nama_barang).join(', ')} melebihi sisa stok untuk
                  tanggal ini. Kurangi jumlahnya sebelum menyimpan.
                </p>
              </Alert>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Catatan" subtitle="Opsional — kebutuhan khusus pelanggan." />
            <Textarea
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              placeholder="mis. Ambil barang sore hari, tambahkan flysheet jika hujan."
              className="mt-4"
            />
          </Card>
        </div>

        <div>
          <Card className="p-5 lg:sticky lg:top-24">
            <CardHeader title="Ringkasan Biaya" subtitle={`${days} hari sewa untuk ${cart.length} jenis barang`} />

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-400">Subtotal per hari</span>
                <span className="font-semibold text-ink-800">{rupiah(subtotalPerDay)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-400">Durasi</span>
                <span className="font-semibold text-ink-800">× {days} hari</span>
              </div>
              <div className="my-2 border-t border-cream-200" />
              <div className="flex items-end justify-between">
                <span className="text-xs font-semibold text-ink-500">Total biaya</span>
                <span className="text-2xl font-extrabold tracking-tight text-forest-800">
                  {rupiah(total)}
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-cream-200 bg-cream-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Pembayaran awal</p>
              <div className="mt-2 flex items-center gap-2">
                <Field label="Jumlah bayar" className="flex-1">
                  <Input
                    type="number"
                    min="0"
                    max={total}
                    value={bayar}
                    onChange={(event) => setBayar(event.target.value)}
                    placeholder="0"
                  />
                </Field>
                <Field label="Metode" className="w-32">
                  <Select value={metode} onChange={(event) => setMetode(event.target.value)}>
                    {METODE_BAYAR.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="mt-2 flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setBayar(String(total))}>
                  Lunasi
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setBayar(String(Math.round(total / 2)))}
                >
                  50%
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setBayar('')}>
                  Kosongkan
                </Button>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-cream-200 pt-3">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Sisa</p>
                  <p className="text-sm font-extrabold text-ink-800">{rupiah(sisa)}</p>
                </div>
                <Badge tone={STATUS_BAYAR_TONE[paymentLabel]}>{paymentLabel}</Badge>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-forest-50 px-3 py-2.5 text-[11px] text-forest-800">
              <Wallet className="size-4 shrink-0" />
              Jaminan: <span className="font-bold">{mode === 'new' ? pelangganBaru.jenis_jaminan : selectedCustomer?.jenis_jaminan || 'KTP'}</span>
            </div>

            {issues.length > 0 ? (
              <Alert tone="warning" className="mt-4">
                <span className="text-xs">
                  <TriangleAlert className="mr-1 inline size-3.5" />
                  Perbaiki jumlah barang sebelum menyimpan.
                </span>
              </Alert>
            ) : null}

            <Button
              size="lg"
              className="mt-4 w-full"
              onClick={submit}
              disabled={submitting || !cart.length || issues.length > 0}
            >
              {submitting ? 'Menyimpan…' : 'Simpan Penyewaan'}
              {!submitting && <ArrowRight className="size-4" />}
            </Button>
            <p className="mt-2 text-center text-[10px] text-ink-400">
              Status pembayaran ({paymentLabel}) tercatat otomatis.
            </p>

            {cart.length > 0 && !issues.length && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-forest-600">
                <CheckCircle2 className="size-3.5" /> Stok tersedia untuk tanggal yang dipilih.
              </div>
            )}

            <p className="mt-4 border-t border-cream-200 pt-3 text-[10px] leading-5 text-ink-400">
              Denda keterlambatan {rupiah(settings.denda_per_hari)} per item per hari. Barang dicek
              kondisinya saat pengembalian.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
