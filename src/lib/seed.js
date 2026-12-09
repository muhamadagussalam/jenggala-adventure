import { DEFAULT_PENGATURAN } from './constants'
import { addDaysISO, diffDays, todayISO } from './format'

export const DEMO_ACCOUNTS = [
  { username: 'pemilik', password: 'jenggala123', peran: 'Pemilik', nama: 'Muhamad Agus Salam' },
  { username: 'admin', password: 'admin123', peran: 'Admin', nama: 'Dimas Adi' },
  { username: 'staf', password: 'staf123', peran: 'Staf', nama: 'Ricky Putra' },
]

const BARANG_SEED = [
  ['BRG-001', 'Tenda Dome 4P', 'Tenda', 10, 75000, 'Tenda dome kapasitas 4 orang, ringan dan kedap air.'],
  ['BRG-002', 'Tenda Compas 4/5', 'Tenda', 8, 35000, 'Tenda compas kapasitas 4–5 orang untuk pendakian.'],
  ['BRG-003', 'Tenda LWY 5/6', 'Tenda', 6, 40000, 'Tenda LWY kapasitas 5–6 orang, cocok untuk keluarga.'],
  ['BRG-004', 'Tenda Dome Pramuka 7/8', 'Tenda', 4, 50000, 'Tenda dome besar kapasitas 7–8 orang.'],
  ['BRG-005', 'Carrier 60L', 'Carrier', 12, 30000, 'Carrier 60 liter dengan rangka nyaman untuk trip panjang.'],
  ['BRG-006', 'Carrier 45L', 'Carrier', 10, 30000, 'Carrier 45 liter untuk pendakian 1–2 hari.'],
  ['BRG-007', 'Daypack 20L', 'Carrier', 15, 20000, 'Tas daypack 20 liter untuk kegiatan ringan.'],
  ['BRG-008', 'Sleeping Bag', 'Pendukung', 15, 10000, 'Sleeping bag hangat dan ringan.'],
  ['BRG-009', 'Matras Biasa', 'Pendukung', 20, 10000, 'Matras gulung busa tebal.'],
  ['BRG-010', 'Matras Aluminium Foil', 'Pendukung', 15, 15000, 'Matras aluminium foil, hangat dan ringan.'],
  ['BRG-011', 'Kompor Kotak', 'Alat Masak', 8, 10000, 'Kompor portable kotak untuk memasak di camp.'],
  ['BRG-012', 'Nesting 3 Pcs', 'Alat Masak', 10, 15000, 'Set nesting 3 pcs anti lengket.'],
  ['BRG-013', 'Headlamp', 'Pendukung', 18, 15000, 'Headlamp LED dengan mode terang dan hemat.'],
  ['BRG-014', 'Kursi Lipat', 'Pendukung', 12, 10000, 'Kursi lipat ringan untuk area camp.'],
  ['BRG-015', 'Meja Lipat', 'Pendukung', 10, 15000, 'Meja lipat aluminium ukuran praktis.'],
  ['BRG-016', 'Flysheet', 'Pendukung', 12, 15000, 'Flysheet dan tiang untuk perlindungan tambahan.'],
]

const PELANGGAN_SEED = [
  ['PLG-001', 'Andri Pratama', '081234567890', 'KTP', 'Pelanggan langganan akhir pekan.'],
  ['PLG-002', 'Ricky Maulana', '081345678901', 'SIM', ''],
  ['PLG-003', 'Budi Santoso', '081277665544', 'KTP', ''],
  ['PLG-004', 'Siti Nurhaliza', '081298765432', 'Kartu Pelajar', 'Siswa SMK.'],
  ['PLG-005', 'Dimas Arya', '081311223344', 'KTP', ''],
  ['PLG-006', 'Nabila Putri', '081355667788', 'Kartu Pelajar', 'Anggota komunitas pendaki kampus.'],
]

const PENGGUNA_SEED = DEMO_ACCOUNTS.map((account, index) => ({
  id_pengguna: `USR-${String(index + 1).padStart(3, '0')}`,
  nama: account.nama,
  username: account.username,
  peran: account.peran,
  aktif: true,
  password: account.password,
}))

const RENTAL_SEED = [
  {
    id: 'TRX-0015',
    pelanggan: 'PLG-005',
    pengguna: 'USR-003',
    start: 0,
    end: 2,
    status: 'Aktif',
    items: [
      ['BRG-002', 1],
      ['BRG-008', 2],
    ],
    paid: 55000,
    metode: 'Transfer',
  },
  {
    id: 'TRX-0014',
    pelanggan: 'PLG-006',
    pengguna: 'USR-003',
    start: 0,
    end: 3,
    status: 'Aktif',
    items: [
      ['BRG-003', 1],
      ['BRG-014', 2],
    ],
    paid: 60000,
    metode: 'Transfer',
    catatan: 'Ambil sore, rencana turun gunung Minggu.',
  },
  {
    id: 'TRX-0013',
    pelanggan: 'PLG-001',
    pengguna: 'USR-002',
    start: 0,
    end: 2,
    status: 'Aktif',
    items: [
      ['BRG-001', 1],
      ['BRG-009', 1],
    ],
    paid: 100000,
    metode: 'Tunai',
  },
  {
    id: 'TRX-0012',
    pelanggan: 'PLG-002',
    pengguna: 'USR-003',
    start: -1,
    end: 1,
    status: 'Aktif',
    items: [
      ['BRG-005', 1],
      ['BRG-008', 2],
    ],
    paid: 100000,
    metode: 'Transfer',
  },
  {
    id: 'TRX-0011',
    pelanggan: 'PLG-003',
    pengguna: 'USR-003',
    start: -4,
    end: -1,
    status: 'Aktif',
    items: [
      ['BRG-002', 1],
      ['BRG-011', 1],
    ],
    paid: 135000,
    metode: 'Tunai',
    catatan: 'Terlambat 1 hari, pelanggan belum mengembalikan.',
  },
  {
    id: 'TRX-0010',
    pelanggan: 'PLG-004',
    pengguna: 'USR-002',
    start: -9,
    end: -7,
    status: 'Selesai',
    items: [
      ['BRG-004', 1],
      ['BRG-010', 2],
      ['BRG-012', 1],
    ],
    paid: 190000,
    metode: 'Transfer',
    returned: { tgl: -6, kondisi: 'Baik', denda: 40000, catatan: 'Terlambat 1 hari.' },
  },
  {
    id: 'TRX-0009',
    pelanggan: 'PLG-005',
    pengguna: 'USR-003',
    start: -13,
    end: -10,
    status: 'Selesai',
    items: [
      ['BRG-006', 1],
      ['BRG-013', 1],
    ],
    paid: 135000,
    metode: 'Transfer',
    returned: { tgl: -10, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0008',
    pelanggan: 'PLG-003',
    pengguna: 'USR-003',
    start: -22,
    end: -20,
    status: 'Selesai',
    items: [
      ['BRG-001', 2],
      ['BRG-009', 4],
    ],
    paid: 380000,
    metode: 'Transfer',
    returned: {
      tgl: -20,
      kondisi: 'Rusak Ringan',
      denda: 25000,
      detail: [{ id_barang: 'BRG-009', kondisi: 'Rusak Ringan', denda: 25000 }],
      catatan: 'Satu matras sobek kecil, diganti biaya perbaikan.',
    },
  },
  {
    id: 'TRX-0007',
    pelanggan: 'PLG-001',
    pengguna: 'USR-002',
    start: -36,
    end: -33,
    status: 'Selesai',
    items: [
      ['BRG-005', 2],
      ['BRG-008', 4],
    ],
    paid: 300000,
    metode: 'Tunai',
    returned: { tgl: -33, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0006',
    pelanggan: 'PLG-002',
    pengguna: 'USR-003',
    start: -52,
    end: -49,
    status: 'Selesai',
    items: [
      ['BRG-002', 2],
      ['BRG-011', 2],
    ],
    paid: 270000,
    metode: 'Transfer',
    returned: { tgl: -49, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0005',
    pelanggan: 'PLG-004',
    pengguna: 'USR-002',
    start: -75,
    end: -72,
    status: 'Selesai',
    items: [
      ['BRG-003', 2],
      ['BRG-012', 2],
      ['BRG-014', 4],
    ],
    paid: 450000,
    metode: 'Transfer',
    returned: { tgl: -72, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0004',
    pelanggan: 'PLG-005',
    pengguna: 'USR-003',
    start: -105,
    end: -102,
    status: 'Selesai',
    items: [
      ['BRG-001', 1],
      ['BRG-008', 2],
      ['BRG-010', 2],
    ],
    paid: 375000,
    metode: 'Tunai',
    returned: { tgl: -102, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0003',
    pelanggan: 'PLG-006',
    pengguna: 'USR-003',
    start: -135,
    end: -132,
    status: 'Selesai',
    items: [
      ['BRG-005', 1],
      ['BRG-006', 1],
      ['BRG-013', 2],
    ],
    paid: 270000,
    metode: 'Transfer',
    returned: { tgl: -132, kondisi: 'Baik', denda: 0 },
  },
  {
    id: 'TRX-0002',
    pelanggan: 'PLG-003',
    pengguna: 'USR-002',
    start: -165,
    end: -162,
    status: 'Selesai',
    items: [
      ['BRG-002', 3],
      ['BRG-009', 3],
    ],
    paid: 405000,
    metode: 'Tunai',
    returned: { tgl: -162, kondisi: 'Baik', denda: 0 },
  },
]

export function createSeed() {
  const today = todayISO()
  const d = (offset) => addDaysISO(today, offset)

  const barang = BARANG_SEED.map(([id, nama, kategori, stok, harga, deskripsi]) => ({
    id_barang: id,
    nama_barang: nama,
    kategori,
    stok_total: stok,
    harga_per_hari: harga,
    kondisi: 'Baik',
    foto: '',
    deskripsi,
    aktif: true,
  }))

  const price = Object.fromEntries(barang.map((item) => [item.id_barang, item.harga_per_hari]))
  const pelanggan = PELANGGAN_SEED.map(([id, nama, wa, jaminan, catatan]) => ({
    id_pelanggan: id,
    nama,
    no_whatsapp: wa,
    jenis_jaminan: jaminan,
    catatan,
  }))

  const sewa = []
  const detail_sewa = []
  const pembayaran = []
  const pengembalian = []
  let detailNo = 1
  let payNo = 1
  let returnNo = 1

  RENTAL_SEED.forEach((row) => {
    const start = d(row.start)
    const end = d(row.end)
    const days = Math.max(1, diffDays(start, end))
    const total = row.items.reduce((sum, [id, qty]) => sum + (price[id] || 0) * qty, 0) * days

    sewa.push({
      id_sewa: row.id,
      id_pelanggan: row.pelanggan,
      id_pengguna: row.pengguna,
      tgl_sewa: start,
      tgl_kembali_rencana: end,
      status: row.status,
      total_biaya: total,
      catatan: row.catatan || '',
    })

    row.items.forEach(([id, qty]) => {
      detail_sewa.push({
        id_detail: `DTL-${String(detailNo).padStart(4, '0')}`,
        id_sewa: row.id,
        id_barang: id,
        jumlah: qty,
        harga_per_hari: price[id] || 0,
      })
      detailNo += 1
    })

    if (row.paid > 0) {
      pembayaran.push({
        id_bayar: `BYR-${String(payNo).padStart(4, '0')}`,
        id_sewa: row.id,
        metode: row.metode || 'Transfer',
        jumlah: row.paid,
        tgl_bayar: start,
        catatan: row.paid < total ? 'Pembayaran DP' : 'Pembayaran sewa',
      })
      payNo += 1
    }

    if (row.returned) {
      const ret = row.returned
      const denda = Number(ret.denda) || 0
      const detailKondisi = row.items.map(([id, qty]) => {
        const override = (ret.detail || []).find((item) => item.id_barang === id)
        return {
          id_barang: id,
          jumlah: qty,
          kondisi: override?.kondisi || ret.kondisi || 'Baik',
          denda: override?.denda || 0,
        }
      })
      pengembalian.push({
        id_kembali: `KMB-${String(returnNo).padStart(4, '0')}`,
        id_sewa: row.id,
        tgl_kembali: d(ret.tgl),
        kondisi: ret.kondisi || 'Baik',
        denda,
        detail_kondisi: JSON.stringify(detailKondisi),
        catatan: ret.catatan || '',
      })
      returnNo += 1

      if (denda > 0) {
        pembayaran.push({
          id_bayar: `BYR-${String(payNo).padStart(4, '0')}`,
          id_sewa: row.id,
          metode: 'Tunai',
          jumlah: denda,
          tgl_bayar: d(ret.tgl),
          catatan: 'Pembayaran denda',
        })
        payNo += 1
      }
    }
  })

  return {
    pengguna: PENGGUNA_SEED,
    pelanggan,
    barang,
    sewa,
    detail_sewa,
    pembayaran,
    pengembalian,
    pengaturan: { ...DEFAULT_PENGATURAN },
  }
}
