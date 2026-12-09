/**
 * Jenggala Adventure — Google Apps Script API
 * -------------------------------------------
 * Basis data: Google Sheets (satu spreadsheet).
 * Dipanggil oleh Netlify Function (server-side), bukan langsung dari browser.
 *
 * Cara pakai singkat:
 *  1. Buat Google Spreadsheet baru.
 *  2. Extensions > Apps Script, tempel file ini.
 *  3. Project Settings > Script Properties:
 *       SHEET_API_SECRET = (string acak, samakan dengan env Netlify)
 *  4. Jalankan fungsi setup() satu kali, izinkan akses.
 *  5. Deploy > New deployment > Web app:
 *       Execute as: Me
 *       Who has access: Anyone
 *     Salin URL /exec ke env SHEET_API_URL di Netlify.
 */

const SHEET_API_SECRET_KEY = 'SHEET_API_SECRET'

const DEFAULT_SETTINGS = {
  nama_usaha: 'Jenggala Adventure',
  alamat: 'Kp. Bulak Klender, Jakarta Timur',
  telepon: '0812-3456-7890',
  email: 'jenggala.adventure@gmail.com',
  jam_operasional: 'Setiap hari, 08.00 – 20.00 WIB',
  denda_per_hari: 10000,
  template_wa:
    'Halo {nama}, terima kasih telah menyewa di Jenggala Adventure.\n\nTransaksi: {kode}\nBarang: {barang}\nTanggal sewa: {tgl_sewa}\nTanggal kembali: {tgl_kembali}\nTotal: {total}\n\nSelamat menikmati petualangan!',
}

const SETTINGS_FIELDS = [
  'nama_usaha',
  'alamat',
  'telepon',
  'email',
  'jam_operasional',
  'denda_per_hari',
  'template_wa',
]

const SCHEMA = {
  pengguna: {
    sheet: 'Pengguna',
    key: 'id_pengguna',
    prefix: 'USR',
    pad: 3,
    fields: ['id_pengguna', 'nama', 'username', 'peran', 'salt', 'kata_sandi', 'aktif'],
  },
  pelanggan: {
    sheet: 'Pelanggan',
    key: 'id_pelanggan',
    prefix: 'PLG',
    pad: 3,
    fields: ['id_pelanggan', 'nama', 'no_whatsapp', 'jenis_jaminan', 'catatan'],
  },
  barang: {
    sheet: 'Barang',
    key: 'id_barang',
    prefix: 'BRG',
    pad: 3,
    fields: [
      'id_barang',
      'nama_barang',
      'kategori',
      'stok_total',
      'harga_per_hari',
      'kondisi',
      'foto',
      'deskripsi',
      'aktif',
    ],
  },
  sewa: {
    sheet: 'Sewa',
    key: 'id_sewa',
    prefix: 'TRX',
    pad: 4,
    fields: [
      'id_sewa',
      'id_pelanggan',
      'id_pengguna',
      'tgl_sewa',
      'tgl_kembali_rencana',
      'status',
      'total_biaya',
      'catatan',
    ],
  },
  detail_sewa: {
    sheet: 'DetailSewa',
    key: 'id_detail',
    prefix: 'DTL',
    pad: 4,
    fields: ['id_detail', 'id_sewa', 'id_barang', 'jumlah', 'harga_per_hari'],
  },
  pembayaran: {
    sheet: 'Pembayaran',
    key: 'id_bayar',
    prefix: 'BYR',
    pad: 4,
    fields: ['id_bayar', 'id_sewa', 'metode', 'jumlah', 'tgl_bayar', 'catatan'],
  },
  pengembalian: {
    sheet: 'Pengembalian',
    key: 'id_kembali',
    prefix: 'KMB',
    pad: 4,
    fields: ['id_kembali', 'id_sewa', 'tgl_kembali', 'kondisi', 'denda', 'detail_kondisi', 'catatan'],
  },
}

const NUMERIC_FIELDS = {
  stok_total: true,
  harga_per_hari: true,
  jumlah: true,
  total_biaya: true,
  denda: true,
  denda_per_hari: true,
}

const BARANG_SEED = [
  ['Tenda Dome 4P', 'Tenda', 10, 75000, 'Tenda dome kapasitas 4 orang, ringan dan kedap air.'],
  ['Tenda Compas 4/5', 'Tenda', 8, 35000, 'Tenda compas kapasitas 4–5 orang untuk pendakian.'],
  ['Tenda LWY 5/6', 'Tenda', 6, 40000, 'Tenda LWY kapasitas 5–6 orang, cocok untuk keluarga.'],
  ['Tenda Dome Pramuka 7/8', 'Tenda', 4, 50000, 'Tenda dome besar kapasitas 7–8 orang.'],
  ['Carrier 60L', 'Carrier', 12, 30000, 'Carrier 60 liter dengan rangka nyaman untuk trip panjang.'],
  ['Carrier 45L', 'Carrier', 10, 30000, 'Carrier 45 liter untuk pendakian 1–2 hari.'],
  ['Daypack 20L', 'Carrier', 15, 20000, 'Tas daypack 20 liter untuk kegiatan ringan.'],
  ['Sleeping Bag', 'Pendukung', 15, 10000, 'Sleeping bag hangat dan ringan.'],
  ['Matras Biasa', 'Pendukung', 20, 10000, 'Matras gulung busa tebal.'],
  ['Matras Aluminium Foil', 'Pendukung', 15, 15000, 'Matras aluminium foil, hangat dan ringan.'],
  ['Kompor Kotak', 'Alat Masak', 8, 10000, 'Kompor portable kotak untuk memasak di camp.'],
  ['Nesting 3 Pcs', 'Alat Masak', 10, 15000, 'Set nesting 3 pcs anti lengket.'],
  ['Headlamp', 'Pendukung', 18, 15000, 'Headlamp LED dengan mode terang dan hemat.'],
  ['Kursi Lipat', 'Pendukung', 12, 10000, 'Kursi lipat ringan untuk area camp.'],
  ['Meja Lipat', 'Pendukung', 10, 15000, 'Meja lipat aluminium ukuran praktis.'],
  ['Flysheet', 'Pendukung', 12, 15000, 'Flysheet dan tiang untuk perlindungan tambahan.'],
]

const PELANGGAN_SEED = [
  ['Andri Pratama', '081234567890', 'KTP', 'Pelanggan langganan akhir pekan.'],
  ['Ricky Maulana', '081345678901', 'SIM', ''],
  ['Budi Santoso', '081277665544', 'KTP', ''],
  ['Siti Nurhaliza', '081298765432', 'Kartu Pelajar', 'Siswa SMK.'],
  ['Dimas Arya', '081311223344', 'KTP', ''],
  ['Nabila Putri', '081355667788', 'Kartu Pelajar', 'Anggota komunitas pendaki kampus.'],
]

const PENGGUNA_SEED = [
  ['Muhamad Agus Salam', 'pemilik', 'Pemilik', 'jenggala123'],
  ['Dimas Adi', 'admin', 'Admin', 'admin123'],
  ['Ricky Putra', 'staf', 'Staf', 'staf123'],
]

const RENTAL_SEED = [
  {
    pelanggan: 'PLG-005', pengguna: 'USR-003', start: 0, end: 2, status: 'Aktif',
    items: [['BRG-002', 1], ['BRG-008', 2]], paid: 55000, metode: 'Transfer',
  },
  {
    pelanggan: 'PLG-006', pengguna: 'USR-003', start: 0, end: 3, status: 'Aktif',
    items: [['BRG-003', 1], ['BRG-014', 2]], paid: 60000, metode: 'Transfer',
    catatan: 'Ambil sore, rencana turun gunung Minggu.',
  },
  {
    pelanggan: 'PLG-001', pengguna: 'USR-002', start: 0, end: 2, status: 'Aktif',
    items: [['BRG-001', 1], ['BRG-009', 1]], paid: 100000, metode: 'Tunai',
  },
  {
    pelanggan: 'PLG-002', pengguna: 'USR-003', start: -1, end: 1, status: 'Aktif',
    items: [['BRG-005', 1], ['BRG-008', 2]], paid: 100000, metode: 'Transfer',
  },
  {
    pelanggan: 'PLG-003', pengguna: 'USR-003', start: -4, end: -1, status: 'Aktif',
    items: [['BRG-002', 1], ['BRG-011', 1]], paid: 135000, metode: 'Tunai',
    catatan: 'Terlambat 1 hari, pelanggan belum mengembalikan.',
  },
  {
    pelanggan: 'PLG-004', pengguna: 'USR-002', start: -9, end: -7, status: 'Selesai',
    items: [['BRG-004', 1], ['BRG-010', 2], ['BRG-012', 1]], paid: 190000, metode: 'Transfer',
    returned: { tgl: -6, kondisi: 'Baik', denda: 40000, catatan: 'Terlambat 1 hari.' },
  },
  {
    pelanggan: 'PLG-005', pengguna: 'USR-003', start: -13, end: -10, status: 'Selesai',
    items: [['BRG-006', 1], ['BRG-013', 1]], paid: 135000, metode: 'Transfer',
    returned: { tgl: -10, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-003', pengguna: 'USR-003', start: -22, end: -20, status: 'Selesai',
    items: [['BRG-001', 2], ['BRG-009', 4]], paid: 380000, metode: 'Transfer',
    returned: {
      tgl: -20, kondisi: 'Rusak Ringan', denda: 25000,
      detail: [['BRG-009', 'Rusak Ringan', 25000]],
      catatan: 'Satu matras sobek kecil, diganti biaya perbaikan.',
    },
  },
  {
    pelanggan: 'PLG-001', pengguna: 'USR-002', start: -36, end: -33, status: 'Selesai',
    items: [['BRG-005', 2], ['BRG-008', 4]], paid: 300000, metode: 'Tunai',
    returned: { tgl: -33, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-002', pengguna: 'USR-003', start: -52, end: -49, status: 'Selesai',
    items: [['BRG-002', 2], ['BRG-011', 2]], paid: 270000, metode: 'Transfer',
    returned: { tgl: -49, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-004', pengguna: 'USR-002', start: -75, end: -72, status: 'Selesai',
    items: [['BRG-003', 2], ['BRG-012', 2], ['BRG-014', 4]], paid: 450000, metode: 'Transfer',
    returned: { tgl: -72, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-005', pengguna: 'USR-003', start: -105, end: -102, status: 'Selesai',
    items: [['BRG-001', 1], ['BRG-008', 2], ['BRG-010', 2]], paid: 375000, metode: 'Tunai',
    returned: { tgl: -102, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-006', pengguna: 'USR-003', start: -135, end: -132, status: 'Selesai',
    items: [['BRG-005', 1], ['BRG-006', 1], ['BRG-013', 2]], paid: 270000, metode: 'Transfer',
    returned: { tgl: -132, kondisi: 'Baik', denda: 0 },
  },
  {
    pelanggan: 'PLG-003', pengguna: 'USR-002', start: -165, end: -162, status: 'Selesai',
    items: [['BRG-002', 3], ['BRG-009', 3]], paid: 405000, metode: 'Tunai',
    returned: { tgl: -162, kondisi: 'Baik', denda: 0 },
  },
]

/* ────────────────────────────── Entry points ────────────────────────────── */

function doGet() {
  return json_({
    ok: true,
    service: 'Jenggala Adventure API',
    message: 'Endpoint aktif. Kirim POST dengan secret untuk mengakses data.',
  })
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    const secret = getSecret_()

    if (body.secret !== secret) {
      return json_({ ok: false, error: 'Akses ditolak: secret tidak valid.' })
    }

    const action = String(body.action || '')
    const readOnly = action === 'login' || action === 'load'

    if (readOnly) {
      if (action === 'login') return json_({ ok: true, user: login_(body.username, body.password) })
      return json_({ ok: true, data: loadDb_() })
    }

    const lock = LockService.getScriptLock()
    lock.waitLock(25000)
    try {
      let result
      switch (action) {
        case 'save':
          result = { row: saveTable_(body.table, body.row || {}, body.actor) }
          break
        case 'delete':
          result = deleteTable_(body.table, body.id, body.actor)
          break
        case 'saveSettings':
          result = { pengaturan: saveSettings_(body.values || {}, body.actor) }
          break
        case 'createSewa':
          result = createSewa_(body, body.actor)
          break
        case 'createPengembalian':
          result = createPengembalian_(body, body.actor)
          break
        case 'resetDemo':
          requireRole_(body.actor, ['Pemilik'])
          seedAll_()
          result = { data: loadDb_() }
          break
        default:
          throw new Error('Aksi tidak dikenal: ' + action)
      }
      return json_({ ok: true, ...result })
    } finally {
      lock.releaseLock()
    }
  } catch (err) {
    return json_({ ok: false, error: err && err.message ? err.message : 'Terjadi kesalahan di server.' })
  }
}

/* ─────────────────────────────── Setup / seed ────────────────────────────── */

function setup() {
  ensureSchema_()
  ensureSecret_()

  const pengguna = readTable_('pengguna')
  if (!pengguna.length) {
    seedAll_()
    Logger.log('Data demo berhasil dimasukkan ke spreadsheet.')
  } else {
    Logger.log('Spreadsheet sudah berisi data. Seed dilewati.')
  }

  const props = PropertiesService.getScriptProperties()
  const secret = props.getProperty(SHEET_API_SECRET_KEY)
  Logger.log('SHEET_API_SECRET: ' + secret)
  Logger.log('Salin nilai di atas ke environment variable Netlify dengan nama yang sama.')
  Logger.log('Jangan bagikan nilai ini. Deploy sebagai Web App setelah setup selesai.')
}

function diagnostic() {
  ensureSchema_()
  const tables = Object.keys(SCHEMA).map(function (key) {
    return key + ': ' + readTable_(key).length + ' baris'
  })
  Logger.log(tables.join('\n'))
  Logger.log('Pengaturan: ' + JSON.stringify(readSettings_()))
}

/**
 * Jalankan manual dari editor Apps Script untuk mereset password.
 * Contoh: resetPassword('pemilik', 'passwordBaru123')
 */
function resetPassword(username, password) {
  ensureSchema_()
  const loginName = String(username || '').trim().toLowerCase()
  if (!loginName) throw new Error('Username wajib diisi.')
  if (String(password || '').length < 6) throw new Error('Password minimal 6 karakter.')

  const user = readTable_('pengguna').filter(function (row) {
    return String(row.username).toLowerCase() === loginName
  })[0]
  if (!user) throw new Error('Pengguna tidak ditemukan: ' + username)

  const salt = makeSalt_()
  updateObject_('pengguna', user.id_pengguna, {
    salt: salt,
    kata_sandi: hashPassword_(password, salt),
  })
  Logger.log('Password untuk "' + username + '" berhasil direset.')
}

function ensureSecret_() {
  const props = PropertiesService.getScriptProperties()
  if (!props.getProperty(SHEET_API_SECRET_KEY)) {
    props.setProperty(SHEET_API_SECRET_KEY, randomToken_(32))
  }
}

function getSecret_() {
  ensureSecret_()
  return PropertiesService.getScriptProperties().getProperty(SHEET_API_SECRET_KEY)
}

function seedAll_() {
  ensureSchema_()
  const today = todayISO_()
  const d = function (offset) {
    return addDaysISO_(today, offset)
  }

  // Kosongkan seluruh data (header tetap).
  Object.keys(SCHEMA).forEach(function (key) {
    clearData_(SCHEMA[key].sheet)
  })

  // Pengguna dengan password ter-hash.
  const pengguna = PENGGUNA_SEED.map(function (row, index) {
    const salt = makeSalt_()
    return {
      id_pengguna: 'USR-' + pad_(index + 1, 3),
      nama: row[0],
      username: row[1],
      peran: row[2],
      salt: salt,
      kata_sandi: hashPassword_(row[3], salt),
      aktif: true,
    }
  })
  writeTable_('pengguna', pengguna)

  const pelanggan = PELANGGAN_SEED.map(function (row, index) {
    return {
      id_pelanggan: 'PLG-' + pad_(index + 1, 3),
      nama: row[0],
      no_whatsapp: row[1],
      jenis_jaminan: row[2],
      catatan: row[3],
    }
  })
  writeTable_('pelanggan', pelanggan)

  const barang = BARANG_SEED.map(function (row, index) {
    return {
      id_barang: 'BRG-' + pad_(index + 1, 3),
      nama_barang: row[0],
      kategori: row[1],
      stok_total: row[2],
      harga_per_hari: row[3],
      kondisi: 'Baik',
      foto: '',
      deskripsi: row[4],
      aktif: true,
    }
  })
  writeTable_('barang', barang)

  const price = {}
  barang.forEach(function (item) {
    price[item.id_barang] = Number(item.harga_per_hari) || 0
  })

  const sewa = []
  const detail = []
  const pembayaran = []
  const pengembalian = []
  let detailNo = 1
  let bayarNo = 1
  let kembaliNo = 1

  RENTAL_SEED.forEach(function (row) {
    const start = d(row.start)
    const end = d(row.end)
    const days = Math.max(1, diffDays_(start, end))
    const subtotal = row.items.reduce(function (sum, item) {
      return sum + (price[item[0]] || 0) * item[1]
    }, 0)
    const total = subtotal * days

    sewa.push({
      id_sewa: 'TRX-' + pad_(sewa.length + 1, 4),
      id_pelanggan: row.pelanggan,
      id_pengguna: row.pengguna,
      tgl_sewa: start,
      tgl_kembali_rencana: end,
      status: row.status,
      total_biaya: total,
      catatan: row.catatan || '',
    })

    row.items.forEach(function (item) {
      detail.push({
        id_detail: 'DTL-' + pad_(detailNo, 4),
        id_sewa: 'TRX-' + pad_(sewa.length, 4),
        id_barang: item[0],
        jumlah: item[1],
        harga_per_hari: price[item[0]] || 0,
      })
      detailNo += 1
    })

    if (row.paid > 0) {
      pembayaran.push({
        id_bayar: 'BYR-' + pad_(bayarNo, 4),
        id_sewa: 'TRX-' + pad_(sewa.length, 4),
        metode: row.metode || 'Transfer',
        jumlah: row.paid,
        tgl_bayar: start,
        catatan: row.paid < total ? 'Pembayaran DP' : 'Pembayaran sewa',
      })
      bayarNo += 1
    }

    if (row.returned) {
      const ret = row.returned
      const denda = Number(ret.denda) || 0
      const kondisiDetail = row.items.map(function (item) {
        const override = (ret.detail || []).filter(function (entry) {
          return entry[0] === item[0]
        })[0]
        return {
          id_barang: item[0],
          jumlah: item[1],
          kondisi: override ? override[1] : ret.kondisi || 'Baik',
          denda: override ? Number(override[2]) || 0 : 0,
        }
      })
      const idSewa = 'TRX-' + pad_(sewa.length, 4)
      pengembalian.push({
        id_kembali: 'KMB-' + pad_(kembaliNo, 4),
        id_sewa: idSewa,
        tgl_kembali: d(ret.tgl),
        kondisi: ret.kondisi || 'Baik',
        denda: denda,
        detail_kondisi: JSON.stringify(kondisiDetail),
        catatan: ret.catatan || '',
      })
      kembaliNo += 1

      if (denda > 0) {
        pembayaran.push({
          id_bayar: 'BYR-' + pad_(bayarNo, 4),
          id_sewa: idSewa,
          metode: 'Tunai',
          jumlah: denda,
          tgl_bayar: d(ret.tgl),
          catatan: 'Pembayaran denda',
        })
        bayarNo += 1
      }
    }
  })

  writeTable_('sewa', sewa)
  writeTable_('detail_sewa', detail)
  writeTable_('pembayaran', pembayaran)
  writeTable_('pengembalian', pengembalian)

  clearData_('Pengaturan')
  writeSettings_(DEFAULT_SETTINGS)
}

/* ─────────────────────────────── Reads / writes ──────────────────────────── */

function ensureSchema_() {
  Object.keys(SCHEMA).forEach(function (key) {
    ensureSheet_(SCHEMA[key].sheet, SCHEMA[key].fields)
  })
  ensureSheet_('Pengaturan', SETTINGS_FIELDS)
}

function ensureSheet_(name, fields) {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName(name)
  if (!sheet) sheet = ss.insertSheet(name)

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, fields.length).setValues([fields])
    sheet.getRange(1, 1, 1, fields.length).setFontWeight('bold')
    sheet.setFrozenRows(1)
  }
  sheet.getRange('A:ZZ').setNumberFormat('@')
  return sheet
}

function readTable_(key) {
  const cfg = SCHEMA[key]
  if (!cfg) return []
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(cfg.sheet)
  if (!sheet || sheet.getLastRow() < 2) return []

  const values = sheet.getDataRange().getValues()
  const headers = values[0].map(function (header) { return String(header).trim() })
  const rows = []

  for (let i = 1; i < values.length; i += 1) {
    const raw = values[i]
    const row = {}
    headers.forEach(function (header, index) {
      if (!header) return
      row[header] = normalizeValue_(raw[index], header)
    })
    // Baris tanpa ID dianggap baris kosong (mis. sisa baris yang sudah dikosongkan).
    if (row[cfg.key]) rows.push(row)
  }
  return rows
}

function writeTable_(key, rows) {
  const cfg = SCHEMA[key]
  writeObjects_(cfg.sheet, cfg.fields, rows)
}

function writeObjects_(sheetName, fields, rows) {
  const sheet = ensureSheet_(sheetName, fields)
  if (!rows.length) return
  const values = rows.map(function (row) {
    return fields.map(function (field) {
      const value = row[field]
      if (value === undefined || value === null) return ''
      return value
    })
  })
  const start = Math.max(2, sheet.getLastRow() + 1)
  sheet.getRange(start, 1, values.length, fields.length).setNumberFormat('@').setValues(values)
}

function appendObject_(key, object) {
  const cfg = SCHEMA[key]
  const sheet = ensureSheet_(cfg.sheet, cfg.fields)
  const row = cfg.fields.map(function (field) {
    const value = object[field]
    return value === undefined || value === null ? '' : value
  })
  const start = Math.max(2, sheet.getLastRow() + 1)
  sheet.getRange(start, 1, 1, cfg.fields.length).setNumberFormat('@').setValues([row])
}

function updateObject_(key, id, object) {
  const cfg = SCHEMA[key]
  const sheet = ensureSheet_(cfg.sheet, cfg.fields)
  const values = sheet.getDataRange().getValues()
  if (values.length < 2) throw new Error('Data tidak ditemukan.')
  const headers = values[0].map(function (header) { return String(header).trim() })
  const idIndex = headers.indexOf(cfg.key)
  if (idIndex === -1) throw new Error('Kolom ID tidak ditemukan di sheet ' + cfg.sheet + '.')

  for (let i = 1; i < values.length; i += 1) {
    if (String(values[i][idIndex]) !== String(id)) continue
    const merged = {}
    headers.forEach(function (header, index) {
      if (!header) return
      merged[header] = values[i][index]
    })
    cfg.fields.forEach(function (field) {
      if (object[field] !== undefined) merged[field] = object[field]
    })
    const row = headers.map(function (header) {
      const value = merged[header]
      return value === undefined || value === null ? '' : value
    })
    sheet.getRange(i + 1, 1, 1, headers.length).setNumberFormat('@').setValues([row])
    return readRowByIndex_(sheet, headers, i + 1, cfg)
  }
  throw new Error('Data yang diedit tidak ditemukan.')
}

function readRowByIndex_(sheet, headers, rowNumber, cfg) {
  const values = sheet.getRange(rowNumber, 1, 1, headers.length).getValues()[0]
  const row = {}
  headers.forEach(function (header, index) {
    if (!header) return
    row[header] = normalizeValue_(values[index], header)
  })
  return cfg && cfg.key ? row : row
}

function clearData_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName)
  const lastRow = sheet ? sheet.getLastRow() : 0
  if (sheet && lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1)
  }
}

function normalizeValue_(value, field) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd')
  }
  if (field === 'aktif') {
    if (value === '' || value === null || value === undefined) return true
    if (value === false) return false
    return !/^false$/i.test(String(value))
  }
  if (NUMERIC_FIELDS[field]) {
    if (value === '' || value === null || value === undefined) return 0
    const number = Number(value)
    return isNaN(number) ? 0 : number
  }
  if (value === null || value === undefined) return ''
  return String(value)
}

/* ───────────────────────────────── Settings ──────────────────────────────── */

function readSettings_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Pengaturan')
  const output = {}
  SETTINGS_FIELDS.forEach(function (field) {
    output[field] = DEFAULT_SETTINGS[field]
  })
  if (!sheet || sheet.getLastRow() < 2) return output

  const values = sheet.getDataRange().getValues()
  const headers = values[0].map(function (header) { return String(header).trim() })
  const row = values[1]
  headers.forEach(function (header, index) {
    if (SETTINGS_FIELDS.indexOf(header) === -1) return
    output[header] = normalizeValue_(row[index], header)
  })
  return output
}

function writeSettings_(values) {
  const sheet = ensureSheet_('Pengaturan', SETTINGS_FIELDS)
  const row = SETTINGS_FIELDS.map(function (field) {
    const value = values[field]
    return value === undefined || value === null ? '' : value
  })
  sheet.getRange(2, 1, 1, row.length).setNumberFormat('@').setValues([row])
}

function saveSettings_(values, actor) {
  requireRole_(actor, ['Pemilik', 'Admin'])
  const current = readSettings_()
  const merged = {}
  SETTINGS_FIELDS.forEach(function (field) {
    merged[field] = current[field]
  })
  SETTINGS_FIELDS.forEach(function (field) {
    if (values[field] !== undefined) merged[field] = values[field]
  })
  merged.denda_per_hari = Math.max(0, Number(merged.denda_per_hari) || 0)
  merged.nama_usaha = String(merged.nama_usaha || '').trim()
  if (!merged.nama_usaha) throw new Error('Nama usaha wajib diisi.')
  writeSettings_(merged)
  return readSettings_()
}

/* ─────────────────────────────────── Login ───────────────────────────────── */

function login_(username, password) {
  const loginName = String(username || '').trim().toLowerCase()
  if (!loginName || !password) throw new Error('Username dan password wajib diisi.')

  const users = readTable_('pengguna')
  const user = users.filter(function (row) {
    return String(row.username).toLowerCase() === loginName
  })[0]

  if (!user || !user.aktif || !checkPassword_(user, password)) {
    throw new Error('Username atau password salah.')
  }
  return publicUser_(user)
}

function publicUser_(user) {
  return {
    id_pengguna: user.id_pengguna,
    nama: user.nama,
    username: user.username,
    peran: user.peran,
    aktif: user.aktif !== false,
  }
}

/* ─────────────────────────────────── Save ───────────────────────────────── */

function saveTable_(table, row, actor) {
  if (!SCHEMA[table]) throw new Error('Tabel tidak dikenal: ' + table)
  if (table === 'detail_sewa' || table === 'pengembalian') {
    throw new Error('Tabel ini hanya bisa diubah lewat transaksi.')
  }

  if (table === 'pengguna') return savePengguna_(row, actor)
  if (table === 'barang') return saveBarang_(row, actor)
  if (table === 'pelanggan') return savePelanggan_(row, actor)
  if (table === 'pembayaran') return savePembayaran_(row, actor)
  if (table === 'sewa') return saveSewa_(row, actor)
  throw new Error('Tabel tidak didukung.')
}

function savePengguna_(row, actor) {
  requireRole_(actor, ['Pemilik'])
  const cfg = SCHEMA.pengguna
  const rows = readTable_('pengguna')
  const id = String(row.id_pengguna || '')
  const username = String(row.username || '').trim().toLowerCase()
  const nama = String(row.nama || '').trim()
  const peran = String(row.peran || 'Staf')
  const aktif = row.aktif !== false

  if (!nama) throw new Error('Nama pengguna wajib diisi.')
  if (!username) throw new Error('Username wajib diisi.')
  if (['Pemilik', 'Admin', 'Staf'].indexOf(peran) === -1) throw new Error('Peran tidak valid.')

  const duplicate = rows.filter(function (item) {
    return String(item.username).toLowerCase() === username && String(item.id_pengguna) !== id
  })
  if (duplicate.length) throw new Error('Username sudah dipakai.')

  if (id) {
    const current = rows.filter(function (item) { return item.id_pengguna === id })[0]
    if (!current) throw new Error('Pengguna tidak ditemukan.')

    if (id === actor.id_pengguna) {
      if (!aktif) throw new Error('Tidak bisa menonaktifkan akun yang sedang dipakai.')
      if (peran !== 'Pemilik') throw new Error('Peran akun sendiri tidak bisa diturunkan.')
    }

    const updated = {
      id_pengguna: id,
      nama: nama,
      username: username,
      peran: peran,
      aktif: aktif,
      salt: current.salt,
      kata_sandi: current.kata_sandi,
    }

    if (row.password) {
      if (String(row.password).length < 6) throw new Error('Password minimal 6 karakter.')
      const salt = makeSalt_()
      updated.salt = salt
      updated.kata_sandi = hashPassword_(row.password, salt)
    }

    ensurePemilikTersisa_(rows, updated)
    const saved = updateObject_('pengguna', id, updated)
    return publicUser_(saved)
  }

  if (String(row.password || '').length < 6) throw new Error('Password minimal 6 karakter.')
  const salt = makeSalt_()
  const created = {
    id_pengguna: nextId_(rows, cfg),
    nama: nama,
    username: username,
    peran: peran,
    salt: salt,
    kata_sandi: hashPassword_(row.password, salt),
    aktif: aktif,
  }
  appendObject_('pengguna', created)
  return publicUser_(created)
}

function ensurePemilikTersisa_(rows, updated) {
  const pemilikAktif = rows
    .map(function (item) {
      if (item.id_pengguna === updated.id_pengguna) return updated
      return item
    })
    .filter(function (item) {
      return item.peran === 'Pemilik' && item.aktif !== false
    })
  if (!pemilikAktif.length) {
    throw new Error('Harus ada minimal satu Pemilik aktif.')
  }
}

function saveBarang_(row, actor) {
  requireRole_(actor, ['Pemilik', 'Admin'])
  const cfg = SCHEMA.barang
  const rows = readTable_('barang')
  const id = String(row.id_barang || '')
  const nama = String(row.nama_barang || '').trim()
  const harga = Number(row.harga_per_hari) || 0
  const stok = Number(row.stok_total) || 0

  if (!nama) throw new Error('Nama barang wajib diisi.')
  if (harga <= 0) throw new Error('Harga sewa harus lebih dari 0.')
  if (stok < 0) throw new Error('Stok tidak boleh negatif.')

  if (id) {
    const current = rows.filter(function (item) { return item.id_barang === id })[0]
    if (!current) throw new Error('Barang tidak ditemukan.')
    const updated = {
      id_barang: id,
      nama_barang: nama,
      kategori: String(row.kategori || current.kategori || 'Tenda'),
      stok_total: stok,
      harga_per_hari: harga,
      kondisi: String(row.kondisi || current.kondisi || 'Baik'),
      foto: row.foto !== undefined ? String(row.foto || '') : current.foto || '',
      deskripsi: row.deskripsi !== undefined ? String(row.deskripsi || '') : current.deskripsi || '',
      aktif: row.aktif !== false,
    }
    return updateObject_('barang', id, updated)
  }

  const created = {
    id_barang: nextId_(rows, cfg),
    nama_barang: nama,
    kategori: String(row.kategori || 'Tenda'),
    stok_total: stok,
    harga_per_hari: harga,
    kondisi: String(row.kondisi || 'Baik'),
    foto: String(row.foto || ''),
    deskripsi: String(row.deskripsi || ''),
    aktif: row.aktif !== false,
  }
  appendObject_('barang', created)
  return created
}

function savePelanggan_(row, actor) {
  requireRole_(actor, ['Pemilik', 'Admin', 'Staf'])
  const cfg = SCHEMA.pelanggan
  const rows = readTable_('pelanggan')
  const id = String(row.id_pelanggan || '')
  const nama = String(row.nama || '').trim()
  const wa = String(row.no_whatsapp || '').trim()

  if (!nama) throw new Error('Nama pelanggan wajib diisi.')
  if (!wa) throw new Error('Nomor WhatsApp wajib diisi.')

  if (id) {
    const current = rows.filter(function (item) { return item.id_pelanggan === id })[0]
    if (!current) throw new Error('Pelanggan tidak ditemukan.')
    const updated = {
      id_pelanggan: id,
      nama: nama,
      no_whatsapp: wa,
      jenis_jaminan: String(row.jenis_jaminan || current.jenis_jaminan || 'KTP'),
      catatan: row.catatan !== undefined ? String(row.catatan || '') : current.catatan || '',
    }
    return updateObject_('pelanggan', id, updated)
  }

  const created = {
    id_pelanggan: nextId_(rows, cfg),
    nama: nama,
    no_whatsapp: wa,
    jenis_jaminan: String(row.jenis_jaminan || 'KTP'),
    catatan: String(row.catatan || ''),
  }
  appendObject_('pelanggan', created)
  return created
}

function savePembayaran_(row, actor) {
  requireRole_(actor, ['Pemilik', 'Admin', 'Staf'])
  const cfg = SCHEMA.pembayaran
  const rows = readTable_('pembayaran')
  const idSewa = String(row.id_sewa || '')
  const jumlah = Number(row.jumlah) || 0
  if (!idSewa) throw new Error('Transaksi wajib dipilih.')
  if (jumlah <= 0) throw new Error('Jumlah pembayaran harus lebih dari 0.')

  const sewaRows = readTable_('sewa')
  const sewa = sewaRows.filter(function (item) { return item.id_sewa === idSewa })[0]
  if (!sewa) throw new Error('Transaksi tidak ditemukan.')
  if (sewa.status === 'Dibatalkan') throw new Error('Transaksi sudah dibatalkan.')

  const total = Number(sewa.total_biaya) || 0
  const paid = rows
    .filter(function (item) { return item.id_sewa === idSewa })
    .reduce(function (sum, item) { return sum + (Number(item.jumlah) || 0) }, 0)
  const remaining = Math.max(0, total - paid)
  if (remaining <= 0) throw new Error('Transaksi ini sudah lunas.')

  const created = {
    id_bayar: nextId_(rows, cfg),
    id_sewa: idSewa,
    metode: String(row.metode || 'Tunai'),
    jumlah: Math.min(jumlah, remaining),
    tgl_bayar: String(row.tgl_bayar || todayISO_()),
    catatan: String(row.catatan || 'Pembayaran sewa'),
  }
  appendObject_('pembayaran', created)
  return created
}

function saveSewa_(row, actor) {
  requireRole_(actor, ['Pemilik', 'Admin'])
  const rows = readTable_('sewa')
  const id = String(row.id_sewa || '')
  const current = rows.filter(function (item) { return item.id_sewa === id })[0]
  if (!current) throw new Error('Transaksi tidak ditemukan.')

  if (row.status === 'Dibatalkan') {
    if (current.status !== 'Aktif') {
      throw new Error('Hanya transaksi aktif yang bisa dibatalkan.')
    }
    return updateObject_('sewa', id, { status: 'Dibatalkan' })
  }

  return current
}

function deleteTable_(table, id, actor) {
  const cfg = SCHEMA[table]
  if (!cfg) throw new Error('Tabel tidak dikenal: ' + table)
  const rows = readTable_(table)
  const target = rows.filter(function (item) { return String(item[cfg.key]) === String(id) })[0]
  if (!target) throw new Error('Data tidak ditemukan.')

  if (table === 'pengguna') {
    requireRole_(actor, ['Pemilik'])
    if (String(id) === String(actor.id_pengguna)) {
      throw new Error('Tidak bisa menghapus akun yang sedang dipakai.')
    }
    const sisaPemilik = rows.filter(function (item) {
      return item.id_pengguna !== id && item.peran === 'Pemilik' && item.aktif !== false
    })
    if (target.peran === 'Pemilik' && !sisaPemilik.length) {
      throw new Error('Harus ada minimal satu Pemilik aktif.')
    }
  } else if (table === 'barang') {
    requireRole_(actor, ['Pemilik'])
    const dipakai = readTable_('detail_sewa').some(function (item) {
      return item.id_barang === id
    })
    if (dipakai) throw new Error('Barang sudah pernah dipakai transaksi. Nonaktifkan saja.')
  } else if (table === 'pelanggan') {
    requireRole_(actor, ['Pemilik'])
    const dipakai = readTable_('sewa').some(function (item) {
      return item.id_pelanggan === id
    })
    if (dipakai) throw new Error('Pelanggan sudah punya riwayat transaksi. Tidak bisa dihapus.')
  } else {
    throw new Error('Tabel ini tidak bisa dihapus langsung.')
  }

  deleteRow_(table, id)
  return { ok: true }
}

function deleteRow_(table, id) {
  const cfg = SCHEMA[table]
  const sheet = ensureSheet_(cfg.sheet, cfg.fields)
  const values = sheet.getDataRange().getValues()
  if (values.length < 2) throw new Error('Data tidak ditemukan.')
  const headers = values[0].map(function (header) { return String(header).trim() })
  const idIndex = headers.indexOf(cfg.key)

  for (let i = values.length - 1; i >= 1; i -= 1) {
    if (String(values[i][idIndex]) === String(id)) {
      sheet.deleteRow(i + 1)
      return
    }
  }
  throw new Error('Data tidak ditemukan.')
}

/* ────────────────────────────── Create transaksi ─────────────────────────── */

function createSewa_(payload, actor) {
  requireRole_(actor, ['Pemilik', 'Admin', 'Staf'])
  const rawItems = (payload.items || []).filter(function (item) {
    return item && item.id_barang && Number(item.jumlah) > 0
  })
  if (!rawItems.length) throw new Error('Pilih minimal satu barang.')
  if (!payload.tgl_sewa || !payload.tgl_kembali_rencana) {
    throw new Error('Tanggal sewa dan kembali wajib diisi.')
  }

  // Gabungkan baris dengan barang yang sama agar validasi stok tidak bisa diakali.
  const merged = {}
  rawItems.forEach(function (item) {
    merged[item.id_barang] = (merged[item.id_barang] || 0) + Number(item.jumlah)
  })
  const items = Object.keys(merged).map(function (idBarang) {
    return { id_barang: idBarang, jumlah: merged[idBarang] }
  })

  const start = String(payload.tgl_sewa)
  const end = String(payload.tgl_kembali_rencana)
  if (diffDays_(start, end) < 0) {
    throw new Error('Tanggal kembali tidak boleh sebelum tanggal sewa.')
  }

  let idPelanggan = payload.id_pelanggan ? String(payload.id_pelanggan) : ''
  if (idPelanggan) {
    const found = readTable_('pelanggan').filter(function (item) {
      return item.id_pelanggan === idPelanggan
    })[0]
    if (!found) throw new Error('Pelanggan tidak ditemukan.')
  } else {
    const baru = payload.pelangganBaru || {}
    if (!String(baru.nama || '').trim() || !String(baru.no_whatsapp || '').trim()) {
      throw new Error('Nama dan nomor WhatsApp pelanggan wajib diisi.')
    }
    idPelanggan = nextId_(readTable_('pelanggan'), SCHEMA.pelanggan)
    appendObject_('pelanggan', {
      id_pelanggan: idPelanggan,
      nama: String(baru.nama).trim(),
      no_whatsapp: String(baru.no_whatsapp).trim(),
      jenis_jaminan: String(baru.jenis_jaminan || 'KTP'),
      catatan: String(baru.catatan || ''),
    })
  }

  const barangRows = readTable_('barang')
  const sewaRows = readTable_('sewa')
  const detailRows = readTable_('detail_sewa')
  const days = Math.max(1, diffDays_(start, end))
  let total = 0

  items.forEach(function (item) {
    const barang = barangRows.filter(function (row) {
      return row.id_barang === item.id_barang
    })[0]
    if (!barang) throw new Error('Barang tidak ditemukan.')
    if (barang.aktif === false) throw new Error(barang.nama_barang + ' sedang nonaktif.')

    const booked = bookedQty_(sewaRows, detailRows, item.id_barang, start, end)
    const available = Math.max(0, (Number(barang.stok_total) || 0) - booked)
    if (Number(item.jumlah) > available) {
      throw new Error(
        'Stok ' + barang.nama_barang + ' tidak cukup. Tersedia ' + available + ' unit.',
      )
    }
    total += (Number(barang.harga_per_hari) || 0) * Number(item.jumlah) * days
  })

  const idSewa = nextId_(sewaRows, SCHEMA.sewa)
  appendObject_('sewa', {
    id_sewa: idSewa,
    id_pelanggan: idPelanggan,
    id_pengguna: actor.id_pengguna,
    tgl_sewa: start,
    tgl_kembali_rencana: end,
    status: 'Aktif',
    total_biaya: total,
    catatan: String(payload.catatan || ''),
  })

  let detailNo = detailRows.length
  items.forEach(function (item) {
    const barang = barangRows.filter(function (row) { return row.id_barang === item.id_barang })[0]
    detailNo += 1
    appendObject_('detail_sewa', {
      id_detail: 'DTL-' + pad_(detailNo, 4),
      id_sewa: idSewa,
      id_barang: item.id_barang,
      jumlah: Number(item.jumlah),
      harga_per_hari: Number(barang.harga_per_hari) || 0,
    })
  })

  const bayar = Number(payload.pembayaran && payload.pembayaran.jumlah) || 0
  if (bayar > 0) {
    const bayarRows = readTable_('pembayaran')
    appendObject_('pembayaran', {
      id_bayar: nextId_(bayarRows, SCHEMA.pembayaran),
      id_sewa: idSewa,
      metode: String(payload.pembayaran.metode || 'Tunai'),
      jumlah: Math.min(bayar, total),
      tgl_bayar: String(payload.pembayaran.tgl_bayar || start),
      catatan: bayar < total ? 'Pembayaran DP' : 'Pembayaran sewa',
    })
  }

  return { id_sewa: idSewa, total: total }
}

function createPengembalian_(payload, actor) {
  requireRole_(actor, ['Pemilik', 'Admin', 'Staf'])
  const idSewa = String(payload.id_sewa || '')
  const sewaRows = readTable_('sewa')
  const sewa = sewaRows.filter(function (row) { return row.id_sewa === idSewa })[0]
  if (!sewa) throw new Error('Transaksi tidak ditemukan.')
  if (sewa.status !== 'Aktif') throw new Error('Transaksi ini sudah selesai atau dibatalkan.')

  const tglKembali = String(payload.tgl_kembali || todayISO_())
  if (diffDays_(sewa.tgl_sewa, tglKembali) < 0) {
    throw new Error('Tanggal kembali tidak boleh sebelum tanggal sewa.')
  }

  const details = readTable_('detail_sewa').filter(function (row) {
    return row.id_sewa === idSewa
  })
  const settings = readSettings_()
  const totalQty = details.reduce(function (sum, item) {
    return sum + (Number(item.jumlah) || 0)
  }, 0)
  const lateDays = Math.max(0, diffDays_(sewa.tgl_kembali_rencana, tglKembali))
  const lateFee = lateDays * (Number(settings.denda_per_hari) || 0) * totalQty

  const kondisiDetail = details.map(function (item) {
    const input = (payload.items || []).filter(function (row) {
      return row.id_barang === item.id_barang
    })[0]
    return {
      id_barang: item.id_barang,
      jumlah: Number(item.jumlah) || 0,
      kondisi: input ? String(input.kondisi || 'Baik') : 'Baik',
      denda: input ? Math.max(0, Number(input.denda) || 0) : 0,
    }
  })

  const damage = kondisiDetail.reduce(function (sum, item) {
    return sum + (Number(item.denda) || 0)
  }, 0)
  const denda = lateFee + damage
  const kondisi = kondisiDetail.some(function (item) { return item.kondisi === 'Hilang' })
    ? 'Hilang'
    : kondisiDetail.some(function (item) { return item.kondisi === 'Rusak Berat' })
      ? 'Rusak Berat'
      : kondisiDetail.some(function (item) { return item.kondisi === 'Rusak Ringan' })
        ? 'Rusak Ringan'
        : 'Baik'

  const kembaliRows = readTable_('pengembalian')
  const idKembali = nextId_(kembaliRows, SCHEMA.pengembalian)
  appendObject_('pengembalian', {
    id_kembali: idKembali,
    id_sewa: idSewa,
    tgl_kembali: tglKembali,
    kondisi: kondisi,
    denda: denda,
    detail_kondisi: JSON.stringify(kondisiDetail),
    catatan: String(payload.catatan || ''),
  })
  updateObject_('sewa', idSewa, { status: 'Selesai' })

  if (payload.bayarDenda && denda > 0) {
    const bayarRows = readTable_('pembayaran')
    appendObject_('pembayaran', {
      id_bayar: nextId_(bayarRows, SCHEMA.pembayaran),
      id_sewa: idSewa,
      metode: String(payload.metode || 'Tunai'),
      jumlah: denda,
      tgl_bayar: tglKembali,
      catatan: 'Pembayaran denda',
    })
  }

  return {
    id_kembali: idKembali,
    denda: denda,
    lateFee: lateFee,
    damage: damage,
    lateDays: lateDays,
  }
}

/* ─────────────────────────────── Business logic ──────────────────────────── */

function bookedQty_(sewaRows, detailRows, idBarang, start, end) {
  const ids = {}
  sewaRows.forEach(function (row) {
    if (row.status === 'Dibatalkan') return
    const sewaStart = String(row.tgl_sewa)
    const days = Math.max(1, diffDays_(sewaStart, row.tgl_kembali_rencana))
    const occupiedUntil = addDaysISO_(sewaStart, days)
    if (sewaStart < end && start < occupiedUntil) ids[row.id_sewa] = true
  })
  return detailRows
    .filter(function (row) {
      return row.id_barang === idBarang && ids[row.id_sewa]
    })
    .reduce(function (sum, row) {
      return sum + (Number(row.jumlah) || 0)
    }, 0)
}

/* ──────────────────────────────── Helpers ────────────────────────────────── */

function loadDb_() {
  const db = {}
  Object.keys(SCHEMA).forEach(function (key) {
    db[key] = readTable_(key)
  })
  db.pengguna = db.pengguna.map(publicUser_)
  db.pengaturan = readSettings_()
  return db
}

function requireRole_(actor, roles) {
  if (!actor || roles.indexOf(actor.peran) === -1) {
    throw new Error('Peran Anda tidak diizinkan untuk tindakan ini.')
  }
}

function nextId_(rows, cfg) {
  let max = 0
  rows.forEach(function (row) {
    const match = String(row[cfg.key] || '').match(/(\d+)$/)
    if (match) max = Math.max(max, Number(match[1]))
  })
  return cfg.prefix + '-' + pad_(max + 1, cfg.pad)
}

function pad_(value, length) {
  let text = String(value)
  while (text.length < length) text = '0' + text
  return text
}

function makeSalt_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12)
}

function hashPassword_(password, salt) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(salt || '') + String(password || ''),
    Utilities.Charset.UTF_8,
  )
  return digest
    .map(function (byte) {
      const value = byte < 0 ? byte + 256 : byte
      return ('0' + value.toString(16)).slice(-2)
    })
    .join('')
}

function checkPassword_(user, password) {
  if (!user || !user.kata_sandi) return false
  const hash = hashPassword_(password, user.salt || '')
  return hash === String(user.kata_sandi)
}

function randomToken_(length) {
  const bytes = Utilities.getUuid().replace(/-/g, '')
  let token = ''
  while (token.length < length) token += bytes + Utilities.getUuid().replace(/-/g, '')
  return token.slice(0, length)
}

function todayISO_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')
}

function addDaysISO_(value, amount) {
  const base = parseISO_(value)
  base.setDate(base.getDate() + Number(amount || 0))
  return Utilities.formatDate(base, Session.getScriptTimeZone(), 'yyyy-MM-dd')
}

function diffDays_(start, end) {
  const a = parseISO_(start)
  const b = parseISO_(end)
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function parseISO_(value) {
  const text = String(value || '').slice(0, 10)
  const parts = text.split('-').map(Number)
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error('Format tanggal tidak valid: ' + value)
  }
  return new Date(parts[0], parts[1] - 1, parts[2])
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  )
}
