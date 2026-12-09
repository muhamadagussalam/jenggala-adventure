export const APP = {
  name: 'Jenggala Adventure',
  tagline: 'Camping Equipment Rental Management System',
  location: 'Kp. Bulak Klender, Jakarta Timur',
  version: '1.0.0',
}

export const KATEGORI = ['Tenda', 'Carrier', 'Pendukung', 'Alat Masak']

export const JAMINAN = ['KTP', 'SIM', 'Kartu Pelajar']

export const KONDISI_BARANG = ['Baik', 'Perlu Perbaikan']

export const KONDISI_KEMBALI = ['Baik', 'Rusak Ringan', 'Rusak Berat', 'Hilang']

export const METODE_BAYAR = ['Tunai', 'Transfer', 'QRIS']

export const PERAN = ['Pemilik', 'Admin', 'Staf']

export const PERAN_TONE = {
  Pemilik: 'gold',
  Admin: 'info',
  Staf: 'neutral',
}

export const TONE_CLASS = {
  success: 'bg-forest-100 text-forest-800 ring-forest-200',
  warning: 'bg-amber-100 text-amber-800 ring-amber-200',
  danger: 'bg-red-100 text-red-700 ring-red-200',
  info: 'bg-sky-100 text-sky-800 ring-sky-200',
  neutral: 'bg-cream-200 text-ink-700 ring-cream-300',
  gold: 'bg-gold-300/40 text-gold-600 ring-gold-300',
}

export const DOT_CLASS = {
  success: 'bg-forest-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-sky-500',
  neutral: 'bg-ink-400',
  gold: 'bg-gold-500',
}

export const STATUS_SEWA_TONE = {
  Aktif: 'success',
  Terlambat: 'danger',
  Selesai: 'info',
  Dibatalkan: 'neutral',
}

export const STATUS_BAYAR_TONE = {
  Lunas: 'success',
  DP: 'warning',
  'Belum Bayar': 'danger',
}

export const KONDISI_TONE = {
  Baik: 'success',
  'Rusak Ringan': 'warning',
  'Rusak Berat': 'danger',
  Hilang: 'danger',
  'Perlu Perbaikan': 'warning',
}

export const DEFAULT_PENGATURAN = {
  nama_usaha: 'Jenggala Adventure',
  alamat: 'Kp. Bulak Klender, Jakarta Timur',
  telepon: '0812-3456-7890',
  email: 'jenggala.adventure@gmail.com',
  jam_operasional: 'Setiap hari, 08.00 – 20.00 WIB',
  denda_per_hari: 10000,
  template_wa:
    'Halo {nama}, terima kasih telah menyewa di Jenggala Adventure.\n\nTransaksi: {kode}\nBarang: {barang}\nTanggal sewa: {tgl_sewa}\nTanggal kembali: {tgl_kembali}\nTotal: {total}\n\nSelamat menikmati petualangan!',
}

export const WA_VARIABEL = [
  { key: '{nama}', label: 'Nama pelanggan' },
  { key: '{kode}', label: 'Kode transaksi' },
  { key: '{barang}', label: 'Daftar barang' },
  { key: '{tgl_sewa}', label: 'Tanggal sewa' },
  { key: '{tgl_kembali}', label: 'Tanggal kembali' },
  { key: '{total}', label: 'Total biaya' },
]

export const NAV_SECTIONS = [
  {
    label: 'Utama',
    items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', end: true, roles: ['Pemilik', 'Admin', 'Staf'] }],
  },
  {
    label: 'Operasional',
    items: [
      {
        to: '/ketersediaan',
        label: 'Ketersediaan',
        icon: 'calendar',
        roles: ['Pemilik', 'Admin', 'Staf'],
      },
      { to: '/penyewaan', label: 'Penyewaan', icon: 'clipboard', roles: ['Pemilik', 'Admin', 'Staf'] },
      { to: '/pengembalian', label: 'Pengembalian', icon: 'return', roles: ['Pemilik', 'Admin', 'Staf'] },
    ],
  },
  {
    label: 'Data',
    items: [
      { to: '/barang', label: 'Data Barang', icon: 'package', roles: ['Pemilik', 'Admin', 'Staf'] },
      { to: '/pelanggan', label: 'Pelanggan', icon: 'users', roles: ['Pemilik', 'Admin', 'Staf'] },
      { to: '/pembayaran', label: 'Pembayaran', icon: 'wallet', roles: ['Pemilik', 'Admin', 'Staf'] },
    ],
  },
  {
    label: 'Analitik',
    items: [{ to: '/laporan', label: 'Laporan', icon: 'chart', roles: ['Pemilik', 'Admin'] }],
  },
  {
    label: 'Sistem',
    items: [
      { to: '/pengguna', label: 'Pengguna', icon: 'shield', roles: ['Pemilik'] },
      { to: '/pengaturan', label: 'Pengaturan', icon: 'settings', roles: ['Pemilik', 'Admin'] },
    ],
  },
]

export const PAGE_TITLES = {
  '/': 'Dashboard',
  '/ketersediaan': 'Ketersediaan Barang',
  '/penyewaan': 'Daftar Penyewaan',
  '/penyewaan/baru': 'Penyewaan Baru',
  '/pengembalian': 'Pengembalian Barang',
  '/barang': 'Data Barang',
  '/barang/tambah': 'Tambah Barang',
  '/pelanggan': 'Data Pelanggan',
  '/pembayaran': 'Data Pembayaran',
  '/laporan': 'Laporan',
  '/pengguna': 'Manajemen Pengguna',
  '/pengaturan': 'Pengaturan',
}
