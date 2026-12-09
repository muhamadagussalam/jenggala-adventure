const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]
const DAYS_LONG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export const WEEKDAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

/** Ubah 'yyyy-mm-dd' / Date / timestamp menjadi Date lokal (tanpa pergeseran zona waktu). */
export function toDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate())
  }
  const text = String(value).slice(0, 10)
  const [y, m, d] = text.split('-').map(Number)
  if (!y || !m || !d) return null
  const date = new Date(y, m - 1, d)
  return Number.isNaN(date.getTime()) ? null : date
}

export function iso(date) {
  if (!date) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayISO() {
  return iso(new Date())
}

export function addDaysISO(value, amount) {
  const base = toDate(value) || new Date()
  base.setDate(base.getDate() + amount)
  return iso(base)
}

export function diffDays(start, end) {
  const a = toDate(start)
  const b = toDate(end)
  if (!a || !b) return 0
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

export function startOfMonthISO(value = todayISO()) {
  const d = toDate(value) || new Date()
  return iso(new Date(d.getFullYear(), d.getMonth(), 1))
}

export function endOfMonthISO(value = todayISO()) {
  const d = toDate(value) || new Date()
  return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))
}

export function monthKey(value) {
  const d = toDate(value)
  if (!d) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function formatDate(value, style = 'medium') {
  const d = toDate(value)
  if (!d) return '—'
  const day = d.getDate()
  const monthShort = MONTHS_SHORT[d.getMonth()]
  const monthLong = MONTHS_LONG[d.getMonth()]
  const year = d.getFullYear()

  if (style === 'numeric') {
    const pad = (n) => String(n).padStart(2, '0')
    return `${pad(day)}/${pad(d.getMonth() + 1)}/${year}`
  }
  if (style === 'short') return `${day} ${monthShort}`
  if (style === 'long') return `${day} ${monthLong} ${year}`
  if (style === 'full') return `${DAYS_LONG[d.getDay()]}, ${day} ${monthLong} ${year}`
  if (style === 'month') return `${monthLong} ${year}`
  if (style === 'monthShort') return `${monthShort} ${year}`
  return `${day} ${monthShort} ${year}`
}

export function formatMonthYear(value) {
  const d = toDate(value)
  if (!d) return ''
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`
}

export function formatMonthShort(value) {
  const d = toDate(value)
  if (!d) return ''
  return MONTHS_SHORT[d.getMonth()]
}

export function relativeDay(value) {
  const d = toDate(value)
  if (!d) return ''
  const delta = diffDays(todayISO(), iso(d))
  if (delta === 0) return 'Hari ini'
  if (delta === 1) return 'Besok'
  if (delta === -1) return 'Kemarin'
  if (delta > 1) return `${delta} hari lagi`
  return `${Math.abs(delta)} hari lalu`
}

export function rupiah(value) {
  const n = Number(value) || 0
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(n))}`
}

export function number(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value) || 0)
}

export function percent(value, digits = 0) {
  return `${(Number(value) || 0).toFixed(digits)}%`
}

export function waNumber(phone) {
  let digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  else if (digits.startsWith('8')) digits = `62${digits}`
  return digits
}

export function waLink(phone, text = '') {
  const target = waNumber(phone)
  if (!target) return '#'
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${target}${query}`
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function truncate(text = '', length = 60) {
  const value = String(text)
  return value.length > length ? `${value.slice(0, length - 1)}…` : value
}

export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function toCSV(rows, headers) {
  const escape = (value) => {
    const text = value === null || value === undefined ? '' : String(value)
    if (/[",\n;]/.test(text)) return `"${text.replace(/"/g, '""')}"`
    return text
  }
  const head = headers ? `${headers.map(escape).join(',')}\n` : ''
  return head + rows.map((row) => row.map(escape).join(',')).join('\n')
}

export function calendarMatrix(year, monthIndex) {
  const first = new Date(year, monthIndex, 1)
  const startOffset = (first.getDay() + 6) % 7 // Senin = kolom 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < startOffset; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, monthIndex, day))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}
