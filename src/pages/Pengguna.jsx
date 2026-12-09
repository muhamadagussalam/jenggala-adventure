import { useMemo, useState } from 'react'
import {
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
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
  Switch,
  Table,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { PERAN, PERAN_TONE } from '../lib/constants'

const BLANK = { nama: '', username: '', peran: 'Staf', password: '', aktif: true }

const PERAN_DESKRIPSI = {
  Pemilik: 'Akses penuh termasuk kelola akun dan pengaturan.',
  Admin: 'Operasional penuh, tanpa kelola akun.',
  Staf: 'Penyewaan, pengembalian, dan data pelanggan.',
}

export default function Pengguna() {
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

  const rows = useMemo(() => {
    return (data?.pengguna || [])
      .map((row) => ({ ...row, aktif: row.aktif !== false }))
      .sort((a, b) => {
        const order = { Pemilik: 0, Admin: 1, Staf: 2 }
        return (order[a.peran] ?? 9) - (order[b.peran] ?? 9) || a.nama.localeCompare(b.nama)
      })
  }, [data])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return rows
    return rows.filter((row) =>
      `${row.nama} ${row.username} ${row.peran}`.toLowerCase().includes(keyword),
    )
  }, [rows, search])

  const openAdd = () => {
    setEditing(null)
    setForm(BLANK)
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      nama: row.nama || '',
      username: row.username || '',
      peran: row.peran || 'Staf',
      password: '',
      aktif: row.aktif !== false,
    })
    setErrors({})
    setModalOpen(true)
  }

  const submit = async () => {
    const next = {}
    if (!form.nama.trim()) next.nama = 'Nama wajib diisi.'
    if (!form.username.trim()) next.username = 'Username wajib diisi.'
    else if (/\s/.test(form.username.trim())) next.username = 'Username tanpa spasi.'
    if (!editing && !form.password) next.password = 'Password wajib untuk akun baru.'
    if (form.password && form.password.length < 6) next.password = 'Minimal 6 karakter.'
    if (editing && editing.id_pengguna === user?.id_pengguna && !form.aktif) {
      next.aktif = 'Tidak bisa menonaktifkan akun yang sedang dipakai.'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      const payload = {
        nama: form.nama.trim(),
        username: form.username.trim().toLowerCase(),
        peran: form.peran,
        aktif: Boolean(form.aktif),
      }
      if (editing) payload.id_pengguna = editing.id_pengguna
      if (form.password) payload.password = form.password
      await save('pengguna', payload)
      toast.success(editing ? 'Akun pengguna diperbarui.' : 'Akun baru berhasil dibuat.')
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
      await remove('pengguna', deleteTarget.id_pengguna)
      toast.success('Akun pengguna dihapus.')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && !data) return <PageLoader label="Memuat data pengguna…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Manajemen Pengguna" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <button type="button" onClick={refresh} className={buttonClass('primary')}>
          Coba lagi
        </button>
      </div>
    )
  }

  const activeCount = rows.filter((row) => row.aktif).length
  const pemilikCount = rows.filter((row) => row.peran === 'Pemilik').length

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Manajemen Pengguna"
        description="Kelola akun pemilik, admin, dan staf. Pelanggan tidak memiliki akses ke sistem."
        actions={
          <Button onClick={openAdd}>
            <Plus className="size-4" />
            Tambah Pengguna
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Akun" value={rows.length} hint="Pengguna internal" icon={Users} />
        <StatCard
          label="Akun Aktif"
          value={activeCount}
          hint={`${rows.length - activeCount} nonaktif`}
          icon={ShieldCheck}
          tone="sky"
        />
        <StatCard
          label="Pemilik"
          value={pemilikCount}
          hint="Akses penuh sistem"
          icon={UserCog}
          tone="gold"
        />
      </div>

      <Alert tone="info" className="mt-4">
        <span className="text-xs">
          Hak akses ditentukan oleh peran. Hanya Pemilik yang dapat mengelola akun pengguna dan
          menghapus data master.
        </span>
      </Alert>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama, username, atau peran…"
            className="sm:max-w-sm"
          />
          <p className="text-[11px] text-ink-400">
            {filtered.length} dari {rows.length} akun
          </p>
        </div>

        {filtered.length ? (
          <Table minWidth="min-w-[760px]">
            <thead>
              <tr>
                <TH>Pengguna</TH>
                <TH>Username</TH>
                <TH>Peran</TH>
                <TH>Status</TH>
                <TH>Hak Akses</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const isSelf = row.id_pengguna === user?.id_pengguna
                return (
                  <tr key={row.id_pengguna} className="transition hover:bg-cream-50/60">
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={row.nama} size="sm" />
                        <div>
                          <p className="flex items-center gap-1.5 text-xs font-bold text-ink-800">
                            {row.nama}
                            {isSelf && (
                              <Badge tone="info" className="px-1.5 py-0">
                                Anda
                              </Badge>
                            )}
                          </p>
                          <p className="text-[10px] text-ink-400">{row.id_pengguna}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-xs font-medium text-ink-600">{row.username}</TD>
                    <TD>
                      <Badge tone={PERAN_TONE[row.peran] || 'neutral'}>{row.peran}</Badge>
                    </TD>
                    <TD>
                      <Badge tone={row.aktif ? 'success' : 'neutral'} dot>
                        {row.aktif ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </TD>
                    <TD className="max-w-[240px]">
                      <p className="text-[11px] leading-4 text-ink-500">{PERAN_DESKRIPSI[row.peran]}</p>
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <IconButton size="icon-sm" onClick={() => openEdit(row)} title="Edit akun">
                          <Pencil className="size-4" />
                        </IconButton>
                        {!isSelf && (
                          <IconButton
                            size="icon-sm"
                            className="text-red-500 hover:bg-red-50"
                            onClick={() => setDeleteTarget(row)}
                            title="Hapus akun"
                          >
                            <Trash2 className="size-4" />
                          </IconButton>
                        )}
                      </div>
                    </TD>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState
            icon={Users}
            title="Akun tidak ditemukan"
            description="Ubah kata kunci atau tambahkan akun baru."
            action={
              <Button onClick={openAdd}>
                <Plus className="size-4" /> Tambah Pengguna
              </Button>
            }
            className="m-4"
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pengguna' : 'Tambah Pengguna'}
        subtitle={editing ? editing.id_pengguna : 'Buat akun untuk petugas baru'}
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
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap" required error={errors.nama} className="sm:col-span-2">
              <Input
                value={form.nama}
                onChange={(event) => setForm((current) => ({ ...current, nama: event.target.value }))}
                placeholder="Nama pengguna"
                autoFocus
              />
            </Field>
            <Field label="Username" required error={errors.username}>
              <Input
                value={form.username}
                onChange={(event) =>
                  setForm((current) => ({ ...current, username: event.target.value }))
                }
                placeholder="mis. staf2"
                autoComplete="off"
              />
            </Field>
            <Field label="Peran" required>
              <Select
                value={form.peran}
                onChange={(event) => setForm((current) => ({ ...current, peran: event.target.value }))}
              >
                {PERAN.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            label={editing ? 'Password baru' : 'Password'}
            required={!editing}
            error={errors.password}
            hint={
              editing
                ? 'Kosongkan jika tidak ingin mengubah password.'
                : 'Minimal 6 karakter. Password disimpan sebagai hash.'
            }
          >
            <Input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({ ...current, password: event.target.value }))
              }
              placeholder={editing ? '••••••••' : 'Password akun'}
              autoComplete="new-password"
            />
          </Field>

          <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
              Hak akses {form.peran}
            </p>
            <p className="mt-1 text-xs leading-5 text-ink-600">{PERAN_DESKRIPSI[form.peran]}</p>
          </div>

          <div className="rounded-xl border border-cream-200 p-4">
            <Switch
              checked={form.aktif}
              onChange={(value) => setForm((current) => ({ ...current, aktif: value }))}
              label="Akun aktif"
              description="Akun nonaktif tidak bisa masuk ke sistem."
            />
            {errors.aktif && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.aktif}</p>}
          </div>

          {!editing && (
            <div className="flex items-start gap-2 rounded-xl bg-cream-100 p-3 text-[11px] text-ink-500">
              <KeyRound className="mt-0.5 size-3.5 shrink-0 text-forest-500" />
              <p>Berikan username dan password kepada petugas melalui jalur aman. Minta mereka mengganti setelah masuk pertama kali.</p>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus akun pengguna?"
        message={`Akun "${deleteTarget?.nama || ''}" akan dihapus permanen. Riwayat transaksi yang dibuat akun ini tetap tersimpan.`}
        confirmLabel="Hapus akun"
        loading={deleting}
      />
    </div>
  )
}
