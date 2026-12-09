import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Info, Package, Save, Trash2 } from 'lucide-react'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  PageLoader,
  Select,
  Textarea,
  buttonClass,
} from '../components/ui'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { KATEGORI, KONDISI_BARANG, KONDISI_TONE } from '../lib/constants'
import { rupiah } from '../lib/format'
import { compressImage } from '../lib/image'

const BLANK = {
  nama_barang: '',
  kategori: 'Tenda',
  stok_total: 1,
  harga_per_hari: 0,
  kondisi: 'Baik',
  deskripsi: '',
  foto: '',
  aktif: true,
}

export default function BarangForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { data, loading, save } = useData()
  const toast = useToast()
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const existing = data?.barang?.find((item) => item.id_barang === id)
  const [form, setForm] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!existing) return
    setForm({
      ...BLANK,
      ...existing,
      stok_total: Number(existing.stok_total) || 0,
      harga_per_hari: Number(existing.harga_per_hari) || 0,
      aktif: existing.aktif !== false,
    })
  }, [existing?.id_barang])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const validate = () => {
    const next = {}
    if (!form.nama_barang.trim()) next.nama_barang = 'Nama barang wajib diisi.'
    if (!form.kategori) next.kategori = 'Pilih kategori.'
    if (Number(form.stok_total) < 0) next.stok_total = 'Stok tidak boleh negatif.'
    if (Number(form.harga_per_hari) <= 0) next.harga_per_hari = 'Harga harus lebih dari 0.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        nama_barang: form.nama_barang.trim(),
        stok_total: Number(form.stok_total) || 0,
        harga_per_hari: Number(form.harga_per_hari) || 0,
        aktif: Boolean(form.aktif),
      }
      if (isEdit) payload.id_barang = id
      await save('barang', payload)
      toast.success(isEdit ? 'Perubahan barang disimpan.' : 'Barang baru berhasil ditambahkan.')
      navigate('/barang')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImage(file)
      setField('foto', dataUrl)
      toast.success('Foto dikompres dan siap disimpan.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      event.target.value = ''
    }
  }

  if (loading && !data) return <PageLoader label="Menyiapkan formulir…" />

  if (isEdit && data && !existing) {
    return (
      <div>
        <PageHeader title="Edit Barang" />
        <EmptyState
          icon={Package}
          title="Barang tidak ditemukan"
          description="Data barang yang Anda cari sudah dihapus atau kodenya salah."
          action={
            <Link to="/barang" className={buttonClass('primary')}>
              Kembali ke Data Barang
            </Link>
          }
        />
      </div>
    )
  }

  const stock = Number(form.stok_total) || 0

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow={isEdit ? 'Master Data' : 'Barang Baru'}
        title={isEdit ? 'Edit Barang' : 'Tambah Barang'}
        description="Stok adalah jumlah unit yang dimiliki. Ketersediaan per tanggal dihitung otomatis dari transaksi aktif."
        actions={
          <Link to="/barang" className={buttonClass('secondary')}>
            <ArrowLeft className="size-4" />
            Kembali
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            <Field label="Nama Barang" htmlFor="nama" required error={errors.nama_barang}>
              <Input
                id="nama"
                value={form.nama_barang}
                onChange={(event) => setField('nama_barang', event.target.value)}
                placeholder="mis. Tenda Dome 4P"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kategori" htmlFor="kategori" required error={errors.kategori}>
                <Select
                  id="kategori"
                  value={form.kategori}
                  onChange={(event) => setField('kategori', event.target.value)}
                >
                  {KATEGORI.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Kondisi Barang" htmlFor="kondisi">
                <Select
                  id="kondisi"
                  value={form.kondisi}
                  onChange={(event) => setField('kondisi', event.target.value)}
                >
                  {KONDISI_BARANG.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Stok Total"
                htmlFor="stok"
                required
                error={errors.stok_total}
                hint="Jumlah unit fisik yang dimiliki."
              >
                <Input
                  id="stok"
                  type="number"
                  min="0"
                  value={form.stok_total}
                  onChange={(event) => setField('stok_total', event.target.value)}
                />
              </Field>
              <Field
                label="Harga Sewa / Hari"
                htmlFor="harga"
                required
                error={errors.harga_per_hari}
                hint={form.harga_per_hari > 0 ? rupiah(form.harga_per_hari) : 'Tarif harian dalam rupiah.'}
              >
                <Input
                  id="harga"
                  type="number"
                  min="0"
                  step="1000"
                  value={form.harga_per_hari}
                  onChange={(event) => setField('harga_per_hari', event.target.value)}
                />
              </Field>
            </div>

            <Field label="Deskripsi" htmlFor="deskripsi" hint="Opsional — bahan, ukuran, atau catatan perawatan.">
              <Textarea
                id="deskripsi"
                value={form.deskripsi}
                onChange={(event) => setField('deskripsi', event.target.value)}
                placeholder="mis. Tenda dome kapasitas 4 orang, ringan dan kedap air."
              />
            </Field>

            <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
              <p className="text-xs font-semibold text-ink-600">Foto barang</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="size-4" />
                  {form.foto ? 'Ganti Foto' : 'Pilih Foto'}
                </Button>
                {form.foto && (
                  <Button variant="danger-soft" size="sm" onClick={() => setField('foto', '')}>
                    <Trash2 className="size-4" />
                    Hapus Foto
                  </Button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-ink-400">
                JPG/PNG/WebP. Foto otomatis dikompres (maks. ±35 KB) agar tetap ringan di Google Sheets.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-cream-200 p-4">
              <div>
                <p className="text-sm font-semibold text-ink-800">Barang aktif</p>
                <p className="text-xs text-ink-500">Barang nonaktif tidak ditawarkan pada form penyewaan.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(form.aktif)}
                onClick={() => setField('aktif', !form.aktif)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${form.aktif ? 'bg-forest-700' : 'bg-cream-300'}`}
              >
                <span
                  className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${form.aktif ? 'left-[22px]' : 'left-0.5'}`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-cream-200 pt-4">
              <Link to="/barang" className={buttonClass('secondary')}>
                Batal
              </Link>
              <Button type="submit" disabled={submitting}>
                <Save className="size-4" />
                {submitting ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Simpan Barang'}
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-400">Pratinjau</p>
            <ProductImage
              barang={{ ...form, harga_per_hari: Number(form.harga_per_hari) || 0 }}
              className="mt-3 h-44 w-full"
              rounded="rounded-2xl"
            />
            <div className="mt-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-900">{form.nama_barang || 'Nama barang'}</p>
                <p className="text-xs text-ink-400">{form.kategori}</p>
              </div>
              <Badge tone={stock > 0 ? 'success' : 'danger'} dot>
                {stock > 0 ? 'Tersedia' : 'Habis'}
              </Badge>
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-cream-100 pt-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Tarif / hari</p>
                <p className="text-lg font-extrabold text-forest-800">{rupiah(form.harga_per_hari)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-medium uppercase tracking-wider text-ink-400">Stok</p>
                <p className="text-lg font-extrabold text-ink-800">{stock} unit</p>
              </div>
            </div>
            <div className="mt-2">
              <Badge tone={KONDISI_TONE[form.kondisi] || 'success'}>Kondisi: {form.kondisi}</Badge>
            </div>
          </Card>

          <Alert tone="info" title="Stok vs ketersediaan">
            <p className="mt-1 text-xs leading-5">
              Sistem mengurangi stok secara otomatis saat transaksi aktif memakai barang pada tanggal
              tertentu. Anda tidak perlu mengubah stok manual setiap kali ada penyewaan.
            </p>
          </Alert>

          <div className="flex items-start gap-2.5 rounded-xl border border-cream-200 bg-white p-4 text-xs text-ink-500">
            <Info className="mt-0.5 size-4 shrink-0 text-forest-500" />
            <p>
              Ingin menyembunyikan barang dari form sewa tanpa menghapus riwayat? Matikan tombol
              <span className="font-semibold text-ink-700"> Barang aktif</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
