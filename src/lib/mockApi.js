import { diffDays } from './format'
import { availableQty, getBarang, getSettings, itemsOf } from './rental'
import { createSeed } from './seed'

const STORAGE_KEY = 'jenggala_adventure_db_v1'

const TABLE_CONFIG = {
  pengguna: { key: 'id_pengguna', prefix: 'USR', pad: 3 },
  pelanggan: { key: 'id_pelanggan', prefix: 'PLG', pad: 3 },
  barang: { key: 'id_barang', prefix: 'BRG', pad: 3 },
  sewa: { key: 'id_sewa', prefix: 'TRX', pad: 4 },
  detail_sewa: { key: 'id_detail', prefix: 'DTL', pad: 4 },
  pembayaran: { key: 'id_bayar', prefix: 'BYR', pad: 4 },
  pengembalian: { key: 'id_kembali', prefix: 'KMB', pad: 4 },
}

function readDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.barang && parsed.sewa) return parsed
    }
  } catch (error) {
    console.warn('Gagal membaca data demo, membuat ulang.', error)
  }
  const fresh = createSeed()
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
  return fresh
}

function writeDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

function publicDb(db) {
  const copy = JSON.parse(JSON.stringify(db))
  copy.pengguna = (copy.pengguna || []).map(
    ({ password: _password, salt: _salt, kata_sandi: _kataSandi, ...rest }) => rest,
  )
  return copy
}

function currentUser(db, token) {
  const id = String(token || '').replace(/^mock\./, '')
  const user = (db.pengguna || []).find((row) => row.id_pengguna === id)
  if (!user) throw new Error('Sesi berakhir. Silakan masuk kembali.')
  return user
}

function nextId(rows, config) {
  const numbers = (rows || []).map((row) => {
    const value = String(row[config.key] || '')
    const match = value.match(/(\d+)$/)
    return match ? Number(match[1]) : 0
  })
  const max = numbers.length ? Math.max(...numbers) : 0
  return `${config.prefix}-${String(max + 1).padStart(config.pad, '0')}`
}

function ensurePelanggan(db, payload) {
  if (payload.id_pelanggan) {
    const found = (db.pelanggan || []).find((row) => row.id_pelanggan === payload.id_pelanggan)
    if (!found) throw new Error('Pelanggan tidak ditemukan.')
    return found.id_pelanggan
  }
  const baru = payload.pelangganBaru || {}
  if (!baru.nama || !baru.no_whatsapp) {
    throw new Error('Nama dan nomor WhatsApp pelanggan wajib diisi.')
  }
  const row = {
    id_pelanggan: nextId(db.pelanggan, TABLE_CONFIG.pelanggan),
    nama: String(baru.nama).trim(),
    no_whatsapp: String(baru.no_whatsapp).trim(),
    jenis_jaminan: baru.jenis_jaminan || 'KTP',
    catatan: baru.catatan || '',
  }
  db.pelanggan.push(row)
  return row.id_pelanggan
}

export const mockApi = {
  async login(username, password) {
    const db = readDb()
    const user = (db.pengguna || []).find(
      (row) => String(row.username).toLowerCase() === String(username).trim().toLowerCase(),
    )
    const stored = user?.password || user?.kata_sandi
    if (!user || stored !== password) {
      throw new Error('Username atau password salah.')
    }
    if (user.aktif === false) throw new Error('Akun ini sedang dinonaktifkan.')
    const { password: _p, salt: _s, kata_sandi: _k, ...safe } = user
    return { token: `mock.${user.id_pengguna}`, user: safe }
  },

  async load(token) {
    const db = readDb()
    currentUser(db, token)
    return publicDb(db)
  },

  async save(token, table, row) {
    const db = readDb()
    currentUser(db, token)
    const config = TABLE_CONFIG[table]
    if (!config) throw new Error(`Tabel tidak dikenal: ${table}`)

    const rows = db[table] || []
    db[table] = rows
    const key = config.key
    const incoming = { ...row }

    if (incoming[key]) {
      const index = rows.findIndex((item) => item[key] === incoming[key])
      if (index === -1) throw new Error('Data yang diedit tidak ditemukan.')
      const previous = rows[index]
      if (table === 'pengguna') {
        if (!incoming.password) {
          delete incoming.password
        }
        incoming.aktif = incoming.aktif !== false
      }
      rows[index] = { ...previous, ...incoming }
      writeDb(db)
      return publicDb({ ...db, pengguna: rows })[table].find((item) => item[key] === incoming[key])
    }

    if (table === 'pengguna') {
      if (!incoming.username) throw new Error('Username wajib diisi.')
      if (!incoming.password) throw new Error('Password wajib diisi untuk pengguna baru.')
      const duplicate = rows.some(
        (item) => String(item.username).toLowerCase() === String(incoming.username).toLowerCase(),
      )
      if (duplicate) throw new Error('Username sudah dipakai.')
      incoming.aktif = incoming.aktif !== false
    }

    incoming[key] = nextId(rows, config)
    rows.push(incoming)
    writeDb(db)
    const safe = publicDb({ ...db, pengguna: rows })[table]
    return safe.find((item) => item[key] === incoming[key])
  },

  async remove(token, table, id) {
    const db = readDb()
    const user = currentUser(db, token)
    const config = TABLE_CONFIG[table]
    if (!config) throw new Error(`Tabel tidak dikenal: ${table}`)
    if (table === 'pengguna' && id === user.id_pengguna) {
      throw new Error('Tidak bisa menghapus akun yang sedang dipakai.')
    }
    if (table === 'barang' && (db.detail_sewa || []).some((row) => row.id_barang === id)) {
      throw new Error('Barang sudah pernah dipakai transaksi. Nonaktifkan saja.')
    }
    if (table === 'pelanggan' && (db.sewa || []).some((row) => row.id_pelanggan === id)) {
      throw new Error('Pelanggan sudah punya riwayat transaksi. Tidak bisa dihapus.')
    }
    const before = (db[table] || []).length
    db[table] = (db[table] || []).filter((row) => row[config.key] !== id)
    if (db[table].length === before) throw new Error('Data tidak ditemukan.')
    writeDb(db)
    return { ok: true }
  },

  async saveSettings(token, values) {
    const db = readDb()
    currentUser(db, token)
    db.pengaturan = { ...getSettings(db), ...values }
    writeDb(db)
    return db.pengaturan
  },

  async createSewa(token, payload) {
    const db = readDb()
    const user = currentUser(db, token)
    const items = (payload.items || []).filter((item) => item.id_barang && Number(item.jumlah) > 0)
    if (!items.length) throw new Error('Pilih minimal satu barang.')
    if (!payload.tgl_sewa || !payload.tgl_kembali_rencana) {
      throw new Error('Tanggal sewa dan kembali wajib diisi.')
    }

    const idPelanggan = ensurePelanggan(db, payload)
    const start = payload.tgl_sewa
    const end = payload.tgl_kembali_rencana

    for (const item of items) {
      const barang = getBarang(db, item.id_barang)
      if (!barang) throw new Error('Barang tidak ditemukan.')
      const available = availableQty(db, item.id_barang, start, end)
      if (Number(item.jumlah) > available) {
        throw new Error(`Stok ${barang.nama_barang} tidak cukup. Tersedia ${available} unit.`)
      }
    }

    const days = Math.max(1, diffDays(start, end))
    const total = items.reduce((sum, item) => {
      const barang = getBarang(db, item.id_barang)
      return sum + (Number(barang.harga_per_hari) || 0) * Number(item.jumlah)
    }, 0) * days

    const idSewa = nextId(db.sewa, TABLE_CONFIG.sewa)
    db.sewa.push({
      id_sewa: idSewa,
      id_pelanggan: idPelanggan,
      id_pengguna: user.id_pengguna,
      tgl_sewa: start,
      tgl_kembali_rencana: end,
      status: 'Aktif',
      total_biaya: total,
      catatan: payload.catatan || '',
    })

    items.forEach((item) => {
      const barang = getBarang(db, item.id_barang)
      db.detail_sewa.push({
        id_detail: nextId(db.detail_sewa, TABLE_CONFIG.detail_sewa),
        id_sewa: idSewa,
        id_barang: item.id_barang,
        jumlah: Number(item.jumlah),
        harga_per_hari: Number(barang.harga_per_hari) || 0,
      })
    })

    const bayar = Number(payload.pembayaran?.jumlah) || 0
    if (bayar > 0) {
      db.pembayaran.push({
        id_bayar: nextId(db.pembayaran, TABLE_CONFIG.pembayaran),
        id_sewa: idSewa,
        metode: payload.pembayaran?.metode || 'Tunai',
        jumlah: Math.min(bayar, total),
        tgl_bayar: payload.pembayaran?.tgl_bayar || start,
        catatan: bayar < total ? 'Pembayaran DP' : 'Pembayaran sewa',
      })
    }

    writeDb(db)
    return { id_sewa: idSewa, total }
  },

  async createPengembalian(token, payload) {
    const db = readDb()
    currentUser(db, token)
    const sewa = (db.sewa || []).find((row) => row.id_sewa === payload.id_sewa)
    if (!sewa) throw new Error('Transaksi tidak ditemukan.')
    if (sewa.status !== 'Aktif') throw new Error('Transaksi ini sudah selesai atau dibatalkan.')

    const settings = getSettings(db)
    const source = itemsOf(db, sewa.id_sewa)
    const tglKembali = payload.tgl_kembali || payload.tglKembali
    const lateDays = Math.max(0, diffDays(sewa.tgl_kembali_rencana, tglKembali))
    const totalQty = source.reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0)
    const lateFee = lateDays * (Number(settings.denda_per_hari) || 0) * totalQty

    const detail = source.map((item) => {
      const input = (payload.items || []).find((row) => row.id_barang === item.id_barang)
      return {
        id_barang: item.id_barang,
        jumlah: Number(item.jumlah) || 0,
        kondisi: input?.kondisi || 'Baik',
        denda: Number(input?.denda) || 0,
      }
    })
    const damage = detail.reduce((sum, item) => sum + item.denda, 0)
    const denda = lateFee + damage
    const kondisi = detail.some((item) => item.kondisi === 'Hilang')
      ? 'Hilang'
      : detail.some((item) => item.kondisi === 'Rusak Berat')
        ? 'Rusak Berat'
        : detail.some((item) => item.kondisi === 'Rusak Ringan')
          ? 'Rusak Ringan'
          : 'Baik'

    const idKembali = nextId(db.pengembalian, TABLE_CONFIG.pengembalian)
    db.pengembalian.push({
      id_kembali: idKembali,
      id_sewa: sewa.id_sewa,
      tgl_kembali: tglKembali,
      kondisi,
      denda,
      detail_kondisi: JSON.stringify(detail),
      catatan: payload.catatan || '',
    })
    sewa.status = 'Selesai'

    if (payload.bayarDenda && denda > 0) {
      db.pembayaran.push({
        id_bayar: nextId(db.pembayaran, TABLE_CONFIG.pembayaran),
        id_sewa: sewa.id_sewa,
        metode: payload.metode || 'Tunai',
        jumlah: denda,
        tgl_bayar: tglKembali,
        catatan: 'Pembayaran denda',
      })
    }

    writeDb(db)
    return { id_kembali: idKembali, denda, lateFee, damage, lateDays }
  },

  async resetDemo(token) {
    const db = readDb()
    currentUser(db, token)
    const fresh = createSeed()
    writeDb(fresh)
    return publicDb(fresh)
  },
}
