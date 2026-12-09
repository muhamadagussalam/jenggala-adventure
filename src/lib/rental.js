import { DEFAULT_PENGATURAN } from './constants'
import {
  addDaysISO,
  diffDays,
  formatDate,
  formatMonthShort,
  iso,
  monthKey,
  rupiah,
  toDate,
  todayISO,
  waLink,
} from './format'

export function getBarang(data, id) {
  return (data?.barang || []).find((item) => item.id_barang === id) || null
}

export function getPelanggan(data, id) {
  return (data?.pelanggan || []).find((item) => item.id_pelanggan === id) || null
}

export function getPengguna(data, id) {
  return (data?.pengguna || []).find((item) => item.id_pengguna === id) || null
}

export function getSettings(data) {
  return { ...DEFAULT_PENGATURAN, ...(data?.pengaturan || {}) }
}

export function itemsOf(data, idSewa) {
  return (data?.detail_sewa || [])
    .filter((row) => row.id_sewa === idSewa)
    .map((row) => ({
      ...row,
      barang: getBarang(data, row.id_barang),
    }))
}

export function paymentsOf(data, idSewa) {
  return (data?.pembayaran || [])
    .filter((row) => row.id_sewa === idSewa)
    .sort((a, b) => String(a.tgl_bayar).localeCompare(String(b.tgl_bayar)))
}

export function returnOf(data, idSewa) {
  return (data?.pengembalian || []).find((row) => row.id_sewa === idSewa) || null
}

export function paidOf(data, idSewa) {
  return paymentsOf(data, idSewa).reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
}

/** Durasi sewa dalam hari. Tanggal kembali adalah hari barang diantar kembali. */
export function rentalDays(sewa) {
  if (!sewa) return 0
  return Math.max(1, diffDays(sewa.tgl_sewa, sewa.tgl_kembali_rencana))
}

/** Tanggal terakhir barang masih terpakai (eksklusif). */
export function occupiedUntil(sewa) {
  if (!sewa) return ''
  return addDaysISO(sewa.tgl_sewa, rentalDays(sewa))
}

export function isCancelled(sewa) {
  return sewa?.status === 'Dibatalkan'
}

function normalizeRange(start, end) {
  if (!start) return { start: '', end: '' }
  const safeEnd = !end || end <= start ? addDaysISO(start, 1) : end
  return { start, end: safeEnd }
}

/** Apakah sewa memakai barang pada rentang [start, end) — end eksklusif. */
export function occupiesRange(sewa, start, end) {
  if (!sewa || isCancelled(sewa)) return false
  const { start: s, end: e } = normalizeRange(start, end)
  if (!s || !e) return false
  return sewa.tgl_sewa < e && s < occupiedUntil(sewa)
}

export function occupiesDay(sewa, day) {
  return occupiesRange(sewa, day, addDaysISO(day, 1))
}

export function bookedQty(data, idBarang, start, end, excludeSewaId = null) {
  const { start: s, end: e } = normalizeRange(start, end)
  const rentals = (data?.sewa || []).filter(
    (row) => row.id_sewa !== excludeSewaId && occupiesRange(row, s, e),
  )
  const ids = new Set(rentals.map((row) => row.id_sewa))
  return (data?.detail_sewa || [])
    .filter((row) => row.id_barang === idBarang && ids.has(row.id_sewa))
    .reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
}

export function availableQty(data, idBarang, start, end, excludeSewaId = null) {
  const barang = getBarang(data, idBarang)
  if (!barang) return 0
  const stock = Number(barang.stok_total) || 0
  return Math.max(0, stock - bookedQty(data, idBarang, start, end, excludeSewaId))
}

export function bookingsOnDay(data, idBarang, day) {
  const rentals = (data?.sewa || []).filter((row) => occupiesDay(row, day))
  return rentals
    .map((sewa) => {
      const qty = (data?.detail_sewa || [])
        .filter((row) => row.id_sewa === sewa.id_sewa && row.id_barang === idBarang)
        .reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
      if (!qty) return null
      return { sewa, qty, pelanggan: getPelanggan(data, sewa.id_pelanggan) }
    })
    .filter(Boolean)
}

export function availableOnDay(data, idBarang, day) {
  const barang = getBarang(data, idBarang)
  if (!barang) return 0
  const booked = bookingsOnDay(data, idBarang, day).reduce((sum, row) => sum + row.qty, 0)
  return Math.max(0, (Number(barang.stok_total) || 0) - booked)
}

export function subtotalOf(data, sewa) {
  return itemsOf(data, sewa?.id_sewa).reduce(
    (sum, row) => sum + (Number(row.jumlah) || 0) * (Number(row.harga_per_hari) || 0),
    0,
  )
}

export function rentalTotal(data, sewa) {
  if (!sewa) return 0
  const stored = Number(sewa.total_biaya) || 0
  if (stored > 0) return stored
  return subtotalOf(data, sewa) * rentalDays(sewa)
}

export function paymentInfo(data, sewa) {
  const total = rentalTotal(data, sewa)
  const paid = paidOf(data, sewa?.id_sewa)
  const remaining = Math.max(0, total - paid)
  let label = 'Belum Bayar'
  if (paid >= total && total > 0) label = 'Lunas'
  else if (paid > 0) label = 'DP'
  return { total, paid, remaining, label }
}

export function isOverdue(sewa, reference = todayISO()) {
  return Boolean(sewa) && sewa.status === 'Aktif' && String(sewa.tgl_kembali_rencana) < reference
}

export function displayStatus(sewa) {
  if (!sewa) return '-'
  if (sewa.status === 'Aktif' && isOverdue(sewa)) return 'Terlambat'
  return sewa.status
}

export function lateDaysOf(sewa, returnDate = todayISO()) {
  if (!sewa) return 0
  return Math.max(0, diffDays(sewa.tgl_kembali_rencana, returnDate))
}

export function lateFeeOf(sewa, data, returnDate = todayISO()) {
  if (!sewa) return 0
  const settings = getSettings(data)
  const itemCount = itemsOf(data, sewa.id_sewa).reduce(
    (sum, row) => sum + (Number(row.jumlah) || 0),
    0,
  )
  return lateDaysOf(sewa, returnDate) * (Number(settings.denda_per_hari) || 0) * itemCount
}

export function rentalWithMeta(data, sewa) {
  if (!sewa) return null
  const pelanggan = getPelanggan(data, sewa.id_pelanggan)
  const items = itemsOf(data, sewa.id_sewa)
  const payment = paymentInfo(data, sewa)
  return {
    ...sewa,
    pelanggan,
    items,
    total: payment.total,
    paid: payment.paid,
    remaining: payment.remaining,
    paymentLabel: payment.label,
    days: rentalDays(sewa),
    displayStatus: displayStatus(sewa),
    overdue: isOverdue(sewa),
  }
}

export function allRentals(data) {
  return (data?.sewa || [])
    .map((row) => rentalWithMeta(data, row))
    .sort((a, b) => {
      const dateCompare = String(b.tgl_sewa).localeCompare(String(a.tgl_sewa))
      if (dateCompare !== 0) return dateCompare
      return String(b.id_sewa).localeCompare(String(a.id_sewa))
    })
}

export function todayStats(data) {
  const today = todayISO()
  const rentals = data?.sewa || []
  const rentalsToday = rentals.filter(
    (row) => row.tgl_sewa === today && row.status !== 'Dibatalkan',
  )
  const active = rentals.filter((row) => row.status === 'Aktif')
  const activeIds = new Set(active.map((row) => row.id_sewa))
  const activeUnits = (data?.detail_sewa || [])
    .filter((row) => activeIds.has(row.id_sewa))
    .reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
  const dueToday = active.filter((row) => String(row.tgl_kembali_rencana) <= today)
  const overdue = active.filter((row) => String(row.tgl_kembali_rencana) < today)
  const thisMonth = monthKey(today)
  const monthIncome = (data?.pembayaran || [])
    .filter((row) => monthKey(row.tgl_bayar) === thisMonth)
    .reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)

  return {
    rentalsToday,
    activeCount: active.length,
    activeUnits,
    dueToday,
    overdue,
    monthIncome,
    today,
  }
}

export function monthlyRevenue(data, months = 6) {
  const now = toDate(todayISO()) || new Date()
  const series = []
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = monthKey(iso(date))
    const value = (data?.pembayaran || [])
      .filter((row) => monthKey(row.tgl_bayar) === key)
      .reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
    const transactions = (data?.sewa || []).filter((row) => monthKey(row.tgl_sewa) === key).length
    series.push({
      key,
      label: formatMonthShort(iso(date)),
      fullLabel: formatDate(iso(date), 'month'),
      value,
      transactions,
    })
  }
  return series
}

export function paymentsInRange(data, start, end) {
  return (data?.pembayaran || []).filter(
    (row) => (!start || String(row.tgl_bayar) >= start) && (!end || String(row.tgl_bayar) <= end),
  )
}

export function revenueInRange(data, start, end) {
  return paymentsInRange(data, start, end).reduce((sum, row) => sum + (Number(row.jumlah) || 0), 0)
}

export function penaltiesInRange(data, start, end) {
  return (data?.pengembalian || [])
    .filter(
      (row) =>
        (!start || String(row.tgl_kembali) >= start) && (!end || String(row.tgl_kembali) <= end),
    )
    .reduce((sum, row) => sum + (Number(row.denda) || 0), 0)
}

export function rentalsInRange(data, start, end) {
  return allRentals(data).filter(
    (row) =>
      (!start || String(row.tgl_sewa) >= start) && (!end || String(row.tgl_sewa) <= end),
  )
}

export function topItems(data, limit = 5) {
  const grouped = new Map()
  const validIds = new Set(
    (data?.sewa || []).filter((row) => row.status !== 'Dibatalkan').map((row) => row.id_sewa),
  )
  ;(data?.detail_sewa || []).forEach((row) => {
    if (!validIds.has(row.id_sewa)) return
    const current = grouped.get(row.id_barang) || 0
    grouped.set(row.id_barang, current + (Number(row.jumlah) || 0))
  })
  const rows = [...grouped.entries()]
    .map(([idBarang, qty]) => ({ barang: getBarang(data, idBarang), qty }))
    .filter((row) => row.barang)
    .sort((a, b) => b.qty - a.qty)
  const total = rows.reduce((sum, row) => sum + row.qty, 0) || 1
  return rows.slice(0, limit).map((row) => ({ ...row, percent: (row.qty / total) * 100 }))
}

export function categoryRevenue(data, start, end) {
  const grouped = new Map()
  rentalsInRange(data, start, end)
    .filter((row) => row.status !== 'Dibatalkan')
    .forEach((row) => {
      const days = rentalDays(row)
      row.items.forEach((item) => {
        const kategori = item.barang?.kategori || 'Lainnya'
        const value = (Number(item.jumlah) || 0) * (Number(item.harga_per_hari) || 0) * days
        grouped.set(kategori, (grouped.get(kategori) || 0) + value)
      })
    })
  const rows = [...grouped.entries()].map(([kategori, value]) => ({ kategori, value }))
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1
  return rows
    .sort((a, b) => b.value - a.value)
    .map((row) => ({ ...row, percent: (row.value / total) * 100 }))
}

export function summarizeItems(items, max = 2) {
  if (!items?.length) return '—'
  const parts = items.map((item) => `${item.barang?.nama_barang || 'Barang'} ×${item.jumlah}`)
  if (parts.length <= max) return parts.join(', ')
  return `${parts.slice(0, max).join(', ')} +${parts.length - max} lainnya`
}

export function buildWaMessage({ sewa, pelanggan, items, settings, total }) {
  const template = settings?.template_wa || DEFAULT_PENGATURAN.template_wa
  const barangText = (items || [])
    .map((item) => `${item.barang?.nama_barang || 'Barang'} ×${item.jumlah}`)
    .join(', ')
  const values = {
    '{nama}': pelanggan?.nama || '',
    '{kode}': sewa?.id_sewa || '',
    '{barang}': barangText,
    '{tgl_sewa}': formatDate(sewa?.tgl_sewa),
    '{tgl_kembali}': formatDate(sewa?.tgl_kembali_rencana),
    '{total}': rupiah(total ?? 0),
  }
  return Object.entries(values).reduce(
    (text, [key, value]) => text.split(key).join(value),
    template,
  )
}

export function whatsappHref({ sewa, pelanggan, items, settings, total }) {
  const text = buildWaMessage({ sewa, pelanggan, items, settings, total })
  return waLink(pelanggan?.no_whatsapp, text)
}
