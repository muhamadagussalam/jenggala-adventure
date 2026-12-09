import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, Package, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { ProductImage } from '../components/ProductImage'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  PageHeader,
  PageLoader,
  SearchInput,
  Select,
  StatCard,
  Table,
  TD,
  TH,
  buttonClass,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { KATEGORI, KONDISI_TONE } from '../lib/constants'
import { rupiah } from '../lib/format'

export default function Barang() {
  const { data, loading, error, refresh, remove } = useData()
  const { user } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [kategori, setKategori] = useState('Semua')
  const [status, setStatus] = useState('Semua')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const canManage = ['Pemilik', 'Admin'].includes(user?.peran)
  const canDelete = user?.peran === 'Pemilik'
  const rows = data?.barang || []

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return rows.filter((item) => {
      const matchSearch =
        !keyword ||
        `${item.nama_barang} ${item.id_barang} ${item.kategori}`.toLowerCase().includes(keyword)
      const matchKategori = kategori === 'Semua' || item.kategori === kategori
      let matchStatus = true
      if (status === 'Tersedia') matchStatus = Number(item.stok_total) > 0 && item.aktif !== false
      if (status === 'Habis') matchStatus = Number(item.stok_total) === 0
      if (status === 'Nonaktif') matchStatus = item.aktif === false
      return matchSearch && matchKategori && matchStatus
    })
  }, [rows, search, kategori, status])

  const totalUnits = rows.reduce((sum, item) => sum + (Number(item.stok_total) || 0), 0)
  const lowStock = rows.filter((item) => Number(item.stok_total) > 0 && Number(item.stok_total) <= 3).length
  const outOfStock = rows.filter((item) => Number(item.stok_total) === 0).length

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await remove('barang', deleteTarget.id_barang)
      toast.success('Barang berhasil dihapus.')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && !data) return <PageLoader label="Memuat data barang…" />
  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Data Barang" />
        <Alert tone="danger">{error || 'Data belum tersedia.'}</Alert>
        <Button onClick={refresh}>Coba lagi</Button>
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Data Barang"
        description="Kelola stok, tarif harian, dan kondisi seluruh perlengkapan camping."
        actions={
          canManage && (
            <Link to="/barang/tambah" className={buttonClass('primary')}>
              <Plus className="size-4" />
              Tambah Barang
            </Link>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Jenis Barang"
          value={rows.length}
          hint={`${totalUnits} unit tersedia`}
          icon={Boxes}
        />
        <StatCard
          label="Stok Menipis"
          value={lowStock}
          hint="Sisa ≤ 3 unit"
          icon={TriangleAlert}
          tone="gold"
          hintTone={lowStock ? 'danger' : undefined}
        />
        <StatCard
          label="Stok Habis"
          value={outOfStock}
          hint="Perlu restock segera"
          icon={Package}
          tone="rose"
          hintTone={outOfStock ? 'danger' : undefined}
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cream-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama atau kode barang…"
            className="lg:max-w-sm"
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <Select value={kategori} onChange={(event) => setKategori(event.target.value)} className="sm:w-40">
              <option value="Semua">Semua kategori</option>
              {KATEGORI.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-36">
              <option value="Semua">Semua status</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Habis">Stok habis</option>
              <option value="Nonaktif">Nonaktif</option>
            </Select>
          </div>
        </div>

        {filtered.length ? (
          <Table>
            <thead>
              <tr>
                <TH>Barang</TH>
                <TH>Kategori</TH>
                <TH className="text-right">Stok</TH>
                <TH className="text-right">Harga / Hari</TH>
                <TH>Kondisi</TH>
                <TH>Status</TH>
                <TH className="text-right">Aksi</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const stock = Number(item.stok_total) || 0
                return (
                  <tr key={item.id_barang} className="transition hover:bg-cream-50/60">
                    <TD>
                      <div className="flex items-center gap-3">
                        <ProductImage barang={item} className="size-11" rounded="rounded-lg" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink-900">{item.nama_barang}</p>
                          <p className="text-[10px] font-medium text-ink-400">{item.id_barang}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <Badge tone="neutral">{item.kategori}</Badge>
                    </TD>
                    <TD className="text-right">
                      <span className="text-sm font-bold text-ink-800">{stock}</span>
                      <span className="ml-1 text-[10px] text-ink-400">unit</span>
                    </TD>
                    <TD className="text-right text-sm font-semibold text-ink-800">
                      {rupiah(item.harga_per_hari)}
                    </TD>
                    <TD>
                      <Badge tone={KONDISI_TONE[item.kondisi] || 'success'}>{item.kondisi || 'Baik'}</Badge>
                    </TD>
                    <TD>
                      {item.aktif === false ? (
                        <Badge tone="neutral">Nonaktif</Badge>
                      ) : stock > 0 ? (
                        <Badge tone="success" dot>
                          Tersedia
                        </Badge>
                      ) : (
                        <Badge tone="danger" dot>
                          Habis
                        </Badge>
                      )}
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        {canManage && (
                          <Link
                            to={`/barang/${item.id_barang}/edit`}
                            className={buttonClass('ghost', 'icon-sm')}
                            title="Edit barang"
                          >
                            <Pencil className="size-4" />
                          </Link>
                        )}
                        {canDelete && (
                          <IconButton
                            variant="ghost"
                            size="icon-sm"
                            className="text-red-500 hover:bg-red-50 hover:text-red-600"
                            onClick={() => setDeleteTarget(item)}
                            title="Hapus barang"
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
            icon={Package}
            title="Barang tidak ditemukan"
            description="Ubah kata kunci atau filter, atau tambahkan barang baru."
            action={
              canManage && (
                <Link to="/barang/tambah" className={buttonClass('primary')}>
                  <Plus className="size-4" /> Tambah Barang
                </Link>
              )
            }
            className="m-4"
          />
        )}

        <div className="flex items-center justify-between border-t border-cream-200 px-4 py-3 text-[11px] text-ink-400">
          <span>
            Menampilkan {filtered.length} dari {rows.length} barang
          </span>
          <span>Ketersediaan dihitung otomatis dari transaksi aktif</span>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus barang?"
        message={`Barang "${deleteTarget?.nama_barang || ''}" akan dihapus permanen. Barang yang sudah pernah dipakai transaksi tidak bisa dihapus — nonaktifkan saja agar riwayat tetap utuh.`}
        confirmLabel="Hapus barang"
        loading={deleting}
      />
    </div>
  )
}
