import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Clock,
  Database,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Field,
  Input,
  PageHeader,
  PageLoader,
  Textarea,
  buttonClass,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { APP, WA_VARIABEL } from '../lib/constants'
import { USE_MOCK } from '../lib/api'
import { getSettings } from '../lib/rental'
import { rupiah } from '../lib/format'

const BLANK = {
  nama_usaha: '',
  alamat: '',
  telepon: '',
  email: '',
  jam_operasional: '',
  denda_per_hari: 0,
  template_wa: '',
}

export default function Pengaturan() {
  const { data, loading, error, refresh, saveSettings, resetDemo } = useData()
  const { user } = useAuth()
  const toast = useToast()

  const [form, setForm] = useState(BLANK)
  const [initial, setInitial] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [templatePreview, setTemplatePreview] = useState('')

  const settings = useMemo(() => (data ? getSettings(data) : null), [data])

  useEffect(() => {
    if (!settings) return
    const value = {
      ...BLANK,
      ...settings,
      denda_per_hari: Number(settings.denda_per_hari) || 0,
    }
    setForm(value)
    setInitial(value)
  }, [settings?.nama_usaha])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  const canReset = user?.peran === 'Pemilik'

  if (loading && !data) return <PageLoader label="Memuat pengaturan…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Pengaturan" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const validate = () => {
    const next = {}
    if (!form.nama_usaha.trim()) next.nama_usaha = 'Nama usaha wajib diisi.'
    if (!form.telepon.trim()) next.telepon = 'Nomor telepon wajib diisi.'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Format email tidak valid.'
    }
    if (Number(form.denda_per_hari) < 0) next.denda_per_hari = 'Denda tidak boleh negatif.'
    if (!form.template_wa.trim()) next.template_wa = 'Template WhatsApp wajib diisi.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event) => {
    event?.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        nama_usaha: form.nama_usaha.trim(),
        alamat: form.alamat.trim(),
        telepon: form.telepon.trim(),
        email: form.email.trim(),
        jam_operasional: form.jam_operasional.trim(),
        denda_per_hari: Number(form.denda_per_hari) || 0,
        template_wa: form.template_wa,
      }
      await saveSettings(payload)
      setForm(payload)
      setInitial(payload)
      toast.success('Pengaturan berhasil disimpan.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const insertVariable = (key) => {
    setField('template_wa', `${form.template_wa}${form.template_wa.endsWith(' ') || !form.template_wa ? '' : ' '}${key}`)
  }

  const buildPreview = () => {
    const sample = form.template_wa
      .replaceAll('{nama}', 'Andri Pratama')
      .replaceAll('{kode}', 'TRX-0015')
      .replaceAll('{barang}', 'Tenda Compas 4/5 ×1, Sleeping Bag ×2')
      .replaceAll('{tgl_sewa}', '07 Des 2026')
      .replaceAll('{tgl_kembali}', '09 Des 2026')
      .replaceAll('{total}', rupiah(140000))
    setTemplatePreview(sample)
  }

  const confirmReset = async () => {
    setResetting(true)
    try {
      await resetDemo()
      toast.success('Data demo berhasil dimuat ulang.')
      setResetOpen(false)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Pengaturan"
        description="Identitas usaha, aturan denda, dan template pesan WhatsApp untuk pelanggan."
        actions={
          <Button onClick={submit} disabled={saving || !dirty}>
            <Save className="size-4" />
            {saving ? 'Menyimpan…' : dirty ? 'Simpan Perubahan' : 'Tersimpan'}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Identitas Usaha"
              subtitle="Tampil pada nota penyewaan dan pesan WhatsApp."
              action={<Building2 className="size-4 text-ink-300" />}
            />
            <div className="mt-4 space-y-4">
              <Field label="Nama usaha" required error={errors.nama_usaha}>
                <Input
                  value={form.nama_usaha}
                  onChange={(event) => setField('nama_usaha', event.target.value)}
                  placeholder="Jenggala Adventure"
                />
              </Field>
              <Field label="Alamat" error={errors.alamat}>
                <Input
                  value={form.alamat}
                  onChange={(event) => setField('alamat', event.target.value)}
                  placeholder="Alamat usaha"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Telepon / WhatsApp" required error={errors.telepon}>
                  <Input
                    value={form.telepon}
                    onChange={(event) => setField('telepon', event.target.value)}
                    placeholder="08xx-xxxx-xxxx"
                  />
                </Field>
                <Field label="Email" error={errors.email}>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(event) => setField('email', event.target.value)}
                    placeholder="nama@email.com"
                  />
                </Field>
              </div>
              <Field label="Jam operasional">
                <Input
                  value={form.jam_operasional}
                  onChange={(event) => setField('jam_operasional', event.target.value)}
                  placeholder="Setiap hari, 08.00 – 20.00 WIB"
                />
              </Field>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Aturan Denda"
              subtitle="Dipakai otomatis saat proses pengembalian."
              action={<Wallet className="size-4 text-ink-300" />}
            />
            <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-end">
              <Field
                label="Denda keterlambatan / item / hari"
                required
                error={errors.denda_per_hari}
                hint={form.denda_per_hari > 0 ? rupiah(form.denda_per_hari) : 'Dalam rupiah.'}
              >
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  value={form.denda_per_hari}
                  onChange={(event) => setField('denda_per_hari', event.target.value)}
                />
              </Field>
              <div className="rounded-xl bg-cream-50 p-4 text-xs leading-5 text-ink-500">
                Denda dihitung dari jumlah hari terlambat × jumlah unit × tarif denda. Kerusakan
                dicatat terpisah sesuai kondisi barang.
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Template WhatsApp"
              subtitle="Pesan ringkasan yang dikirim dari halaman detail transaksi."
              action={<MessageCircle className="size-4 text-ink-300" />}
            />
            <div className="mt-4">
              <Textarea
                value={form.template_wa}
                onChange={(event) => setField('template_wa', event.target.value)}
                className="min-h-44 font-mono text-xs leading-6"
              />
              {errors.template_wa && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.template_wa}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {WA_VARIABEL.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => insertVariable(item.key)}
                    className="rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-600 transition hover:border-forest-300 hover:bg-forest-50"
                    title={`Sisipkan ${item.label}`}
                  >
                    {item.key}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" size="sm" onClick={buildPreview}>
                  Pratinjau pesan
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setField('template_wa', initial.template_wa)
                    setTemplatePreview('')
                  }}
                >
                  Kembalikan template awal
                </Button>
              </div>
              {templatePreview && (
                <div className="mt-3 rounded-xl border border-forest-200 bg-forest-50 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-forest-600">
                    Pratinjau
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-ink-700">
                    {templatePreview}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {dirty && (
            <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-300 bg-gold-300/25 px-4 py-3 backdrop-blur">
              <p className="text-xs font-semibold text-ink-700">Ada perubahan yang belum disimpan.</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setForm(initial)} disabled={saving}>
                  Batalkan
                </Button>
                <Button size="sm" onClick={submit} disabled={saving}>
                  <Save className="size-3.5" /> Simpan
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <CardHeader title="Ringkasan Usaha" subtitle="Pratinjau data yang tersimpan." />
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <div>
                  <p className="text-sm font-bold text-ink-900">{form.nama_usaha || '—'}</p>
                  <p className="text-[11px] text-ink-400">Nama usaha</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <p className="text-xs leading-5 text-ink-600">{form.alamat || 'Belum diisi'}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <p className="text-xs text-ink-600">{form.telepon || 'Belum diisi'}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <p className="text-xs text-ink-600">{form.email || 'Belum diisi'}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <p className="text-xs text-ink-600">{form.jam_operasional || 'Belum diisi'}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Wallet className="mt-0.5 size-4 shrink-0 text-forest-500" />
                <div>
                  <p className="text-sm font-bold text-ink-900">{rupiah(form.denda_per_hari)}</p>
                  <p className="text-[11px] text-ink-400">Denda per item per hari</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader title="Basis Data" action={<Database className="size-4 text-ink-300" />} />
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Mode</span>
                <Badge tone={USE_MOCK ? 'warning' : 'success'}>
                  {USE_MOCK ? 'Demo lokal' : 'Google Sheets'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Penyimpanan</span>
                <span className="font-semibold text-ink-700">
                  {USE_MOCK ? 'localStorage browser' : 'Spreadsheet online'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Versi aplikasi</span>
                <span className="font-semibold text-ink-700">v{APP.version}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Peran Anda</span>
                <Badge tone={user?.peran === 'Pemilik' ? 'gold' : 'info'}>{user?.peran}</Badge>
              </div>
            </div>
            <p className="mt-3 border-t border-cream-100 pt-3 text-[11px] leading-5 text-ink-400">
              {USE_MOCK
                ? 'Data demo tersimpan di browser ini. Menghapus data situs akan mengembalikan data awal.'
                : 'Semua perubahan langsung ditulis ke Google Sheets melalui Apps Script.'}
            </p>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Zona Demo"
              subtitle="Kembalikan seluruh data ke kondisi awal."
              action={<RotateCcw className="size-4 text-ink-300" />}
            />
            <Alert tone="warning" className="mt-3">
              <span className="text-[11px] leading-5">
                Tindakan ini menghapus semua transaksi, pelanggan, dan perubahan barang yang Anda
                buat, lalu memuat ulang data contoh.
              </span>
            </Alert>
            <Button
              variant="danger-soft"
              className="mt-3 w-full"
              onClick={() => setResetOpen(true)}
              disabled={!canReset}
            >
              <RotateCcw className="size-4" />
              Muat Ulang Data Demo
            </Button>
            {!canReset && (
              <p className="mt-2 text-center text-[10px] text-ink-400">
                Hanya Pemilik yang dapat memuat ulang data demo.
              </p>
            )}
          </Card>

          <div className="flex items-start gap-2.5 rounded-xl border border-cream-200 bg-white p-4 text-[11px] leading-5 text-ink-500">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-forest-500" />
            <p>
              Password akun disimpan sebagai hash SHA-256 dengan salt. Sesi login ditandatangani di
              server Netlify dan tidak menyimpan password di browser.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-cream-200 bg-white p-4 text-[11px] leading-5 text-ink-500">
            <Smartphone className="mt-0.5 size-4 shrink-0 text-forest-500" />
            <p>
              Pelanggan tidak login. Pesanan tetap masuk melalui WhatsApp, lalu dicatat oleh staf di
              menu Penyewaan.
            </p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={confirmReset}
        title="Muat ulang data demo?"
        message="Semua data saat ini dihapus dan diganti dengan data contoh bawaan. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, muat ulang"
        loading={resetting}
      />
    </div>
  )
}
