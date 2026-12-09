import { useMemo, useState } from 'react'
import {
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  PageLoader,
  SearchInput,
  Select,
  StatCard,
  Table,
  TD,
  TH,
  Textarea,
  buttonClass,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { JAMINAN, PERAN_TONE } from '../lib/constants'
import { formatDate, rupiah, waLink } from '../lib/format'
import { allRentals } from '../lib/rental'

const BLANK = { nama: '', no_whatsapp: '', jenis_jaminan: 'KTP', catatan: '' }

export default function Pelanggan() {
  const { data, loading, error, refresh, save, remove } = useData()
  const { user } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const canDelete = user?.peran === 'Pemilik'
  const rentals = useMemo(() => (data ? allRentals(data) : []), [data])

  const rows = useMemo(() => {
    return (data?.pelanggan || [])
      .map((pelanggan) => {
        const history = rentals.filter((row) => row.id_pelanggan === pelanggan.id_pelanggan)
        const active = history.filter((row) => row.status === 'Aktif')
        const valid = history.filter((row) => row.status !== 'Dibatalkan')
        return {
          ...pelanggan,
          totalTransaksi: history.length,
          activeTransaksi: active.length,
          totalBelanja: valid.reduce((sum, row) => sum + row.total, 0),
          lastRental: history[0] || null,
        }
      })
      .sort((a, b) => a.nama.localeCompare(b.nama))
  }, [data, rentals])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return rows
    return rows.filter((row) =>
      `${row.nama} ${row.no_whatsapp} ${row.id_pelanggan} ${row.jenis_jaminan}`
        .toLowerCase()
        .includes(keyword),
    )
  }, [rows, search])

  const openAdd = () => {
    setEditing(null)
    setForm(BLANK)
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (pelanggan) => {
    setEditing(pelanggan)
    setForm({
      nama: pelanggan.nama || '',
      no_whatsapp: pelanggan.no_whatsapp || '',
      jenis_jaminan: pelanggan.jenis_jaminan || 'KTP',
      catatan: pelanggan.catatan || '',
    })
    setErrors({})
    setModalOpen(true)
  }

  const submit = async () => {
    const next = {}
    if (!form.nama.trim()) next.nama = 'Nama pelanggan wajib diisi.'
    if (!form.no_whatsapp.trim()) next.no_whatsapp = 'Nomor WhatsApp wajib diisi.'
    else if (String(form.no_whatsapp).replace(/\D/g, '').length < 9) {
      next.no_whatsapp = 'Nomor WhatsApp terlalu pendek.'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      const payload = {
        ...form,
        nama: form.nama.trim(),
        no_whatsapp: form.no_whatsapp.trim(),
      }
      if (editing) payload.id_pelanggan = editing.id_pelanggan
      await save('pelanggan', payload)
      toast.success(editing ? 'Data pelanggan diperbarui.' : 'Pelanggan baru ditambahkan.')
      setModalOpen(false)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await remove('pelanggan', deleteTarget.id_pelanggan)
      toast.success('Pelanggan dihapus.')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && !data) return <PageLoader label="Memuat data pelanggan…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Data Pelanggan" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const withActive = rows.filter((row) => row.activeTransaksi > 0).length
  const totalSpend = rows.reduce((sum, row) => sum + row.totalBelanja, 0)

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Data Pelanggan"
        description="Riwayat penyewa, nomor WhatsApp, dan jenis jaminan yang dititipkan."
        actions={
          <Button onClick={openAdd}>
            <UserPlus className="size-4" />
            Tambah Pelanggan
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Pelanggan" value={rows.length} hint="Terdaftar di sistem" icon={Users} />
        <StatCard
          label="Sedang Menyewa"
          value={withActive}
          hint="Punya transaksi aktif"
          icon={Users}
          tone="sky"
        />
        <StatCard
          label="Total Nilai Sewa"
          value={rupiah(totalSpend)}
          hint="Akumulasi transaksi sah"
          icon={MessageCircle}
          tone="gold"
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama, nomor, atau kode pelanggan…"
            className="sm:max-w-sm"
          />
          <p className="text-[11px] text-ink-400">
            {filtered.length} dari {rows.length} pelanggan
          </p>
        </div>

        {filtered.length ? (
          <Table minWidth="min-w-[900px]">
            <thead>
              <tr>
                <TH>Pelanggan</TH>
                <TH>WhatsApp</TH>
                <TH>Jaminan</TH>
                <TH className="text-right">Transaksi</TH>
                <TH className="text-right">Nilai Sewa</TH>
                <TH>Sewa Terakhir</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id_pelanggan} className="transition hover:bg-cream-50/60">
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar name={row.nama} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-ink-800">{row.nama}</p>
                        <p className="text-[10px] text-ink-400">{row.id_pelanggan}</p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <a
                      href={waLink(row.no_whatsapp, `Halo ${row.nama}, dari Jenggala Adventure.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-forest-700 hover:text-forest-900"
                    >
                      <MessageCircle className="size-3.5" />
                      {row.no_whatsapp}
                    </a>
                  </TD>
                  <TD>
                    <Badge tone={PERAN_TONE[row.jenis_jaminan] || 'neutral'}>{row.jenis_jaminan}</Badge>
                  </TD>
                  <TD className="text-right">
                    <span className="text-xs font-bold text-ink-800">{row.totalTransaksi}</span>
                    {row.activeTransaksi > 0 && (
                      <Badge tone="success" className="ml-1.5">
                        {row.activeTransaksi} aktif
                      </Badge>
                    )}
                  </TD>
                  <TD className="text-right text-xs font-semibold text-ink-800">
                    {rupiah(row.totalBelanja)}
                  </TD>
                  <TD className="whitespace-nowrap text-xs text-ink-500">
                    {row.lastRental ? formatDate(row.lastRental.tgl_sewa) : '—'}
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-1">
                      <IconButton size="icon-sm" onClick={() => openEdit(row)} title="Edit pelanggan">
                        <Pencil className="size-4" />
                      </IconButton>
                      {canDelete && (
                        <IconButton
                          size="icon-sm"
                          className="text-red-500 hover:bg-red-50"
                          onClick={() => setDeleteTarget(row)}
                          title="Hapus pelanggan"
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      )}
                    </div>
                  </TD>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <EmptyState
            icon={Users}
            title="Pelanggan tidak ditemukan"
            description="Ubah kata kunci atau tambahkan pelanggan baru."
            action={
              <Button onClick={openAdd}>
                <Plus className="size-4" /> Tambah Pelanggan
              </Button>
            }
            className="m-4"
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan'}
        subtitle={editing ? editing.id_pelanggan : 'Data pelanggan baru'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" required error={errors.nama} className="sm:col-span-2">
            <Input
              value={form.nama}
              onChange={(event) => setForm((current) => ({ ...current, nama: event.target.value }))}
              placeholder="Nama pelanggan"
              autoFocus
            />
          </Field>
          <Field label="No. WhatsApp" required error={errors.no_whatsapp}>
            <Input
              value={form.no_whatsapp}
              onChange={(event) =>
                setForm((current) => ({ ...current, no_whatsapp: event.target.value }))
              }
              placeholder="08xxxxxxxxxx"
            />
          </Field>
          <Field label="Jenis jaminan" required>
            <Select
              value={form.jenis_jaminan}
              onChange={(event) =>
                setForm((current) => ({ ...current, jenis_jaminan: event.target.value }))
              }
            >
              {JAMINAN.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Catatan" className="sm:col-span-2" hint="Opsional — komunitas, kebiasaan sewa, dll.">
            <Textarea
              value={form.catatan}
              onChange={(event) => setForm((current) => ({ ...current, catatan: event.target.value }))}
              placeholder="mis. Anggota komunitas pendaki kampus"
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus pelanggan?"
        message={`Data "${deleteTarget?.nama || ''}" akan dihapus. Pelanggan yang sudah memiliki riwayat transaksi tidak bisa dihapus agar laporan tetap utuh.`}
        confirmLabel="Hapus pelanggan"
        loading={deleting}
      />
    </div>
  )
}
