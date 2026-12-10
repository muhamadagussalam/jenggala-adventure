# Jenggala Adventure — Sistem Persewaan Alat Camping

Aplikasi web internal untuk mengelola persewaan alat camping **Jenggala Adventure** (Kp. Bulak Klender, Jakarta Timur). Dibuat sebagai tugas **PTS Startup Digital**.

Pelanggan **tidak** memesan lewat aplikasi ini — aplikasi dipakai oleh **Pemilik, Admin, dan Staf** untuk mencatat penyewaan, memantau stok, menagih pembayaran, dan membuat laporan. Komunikasi ke pelanggan tetap melalui WhatsApp.

## 🔗 Situs demo (sudah online)

**https://jenggala-adventure.netlify.app**

| Peran | Username | Password |
|---|---|---|
| Pemilik | `pemilik` | `jenggala123` |
| Admin | `admin` | `admin123` |
| Staf | `staf` | `staf123` |

Data yang tampil di situs demo dibaca dan ditulis langsung dari **Google Sheets** (bukan data contoh di browser).

## 📦 Repositori GitHub & auto-deploy Netlify

[![Netlify Status](https://api.netlify.com/api/v1/badges/63ac3de3-107a-48d1-8fb9-156daa8f9171/deploy-status)](https://app.netlify.com/projects/jenggala-adventure/deploys)

- **GitHub (publik):** https://github.com/muhamadagussalam/jenggala-adventure
- **Situs live:** https://jenggala-adventure.netlify.app

Repositori ini tersambung ke proyek Netlify `jenggala-adventure`, jadi **setiap `git push` ke branch `main` otomatis memicu build + deploy baru** (build command `npm run build`, publish `dist`, functions `netlify/functions` — sesuai `netlify.toml`).

Alur kerja:

```bash
git add .
git commit -m "pesan perubahan"
git push
# Netlify otomatis build (±1 menit) lalu situs live diperbarui
```

---

## 1. Ringkasan

| | |
|---|---|
| **Jenis aplikasi** | SPA React (internal dashboard) |
| **Hosting** | Netlify — gratis, subdomain `*.netlify.app` |
| **Basis data** | Google Sheets |
| **API** | Netlify Functions → Google Apps Script Web App |
| **Bahasa UI** | Indonesia |
| **Login** | Username + password, 3 peran (Pemilik / Admin / Staf) |

### Fitur utama

- Dashboard ringkasan: penyewaan hari ini, barang disewa, jatuh tempo/terlambat, pendapatan bulan ini, grafik 6 bulan, barang terpopuler.
- **Ketersediaan** per tanggal dengan kalender — mencegah bentrok jadwal.
- **Penyewaan**: daftar transaksi, filter status, pencarian, form sewa baru (pelanggan lama/baru), detail + nota, pembatalan.
- **Pengembalian**: hitung denda keterlambatan otomatis per unit per hari, catat kondisi barang (Baik / Rusak Ringan / Rusak Berat / Hilang), denda kerusakan, dan pembayaran denda.
- **Pembayaran**: catat Tunai / Transfer / QRIS, DP atau pelunasan, daftar tagihan belum lunas.
- **Data Barang**: stok, tarif harian, kondisi, foto (dikompres jadi data URL), aktif/nonaktif, hapus dengan proteksi riwayat transaksi.
- **Pelanggan**: data kontak WhatsApp, jaminan (KTP/SIM/Kartu Pelajar), riwayat transaksi.
- **Laporan**: rekap pendapatan, transaksi, denda per periode + **export CSV**.
- **Pengguna**: kelola akun & peran, reset password, proteksi agar selalu ada satu Pemilik aktif.
- **Pengaturan**: identitas usaha, denda per hari, template pesan WhatsApp, muat ulang data demo.
- Nota sewa siap cetak (print stylesheet), tombol WhatsApp langsung ke pelanggan.

### Akun demo

| Peran | Username | Password |
|---|---|---|
| Pemilik | `pemilik` | `jenggala123` |
| Admin | `admin` | `admin123` |
| Staf | `staf` | `staf123` |

Akun ini otomatis dibuat saat `setup()` dijalankan di Apps Script.

### Hak akses

| Menu / aksi | Pemilik | Admin | Staf |
|---|:---:|:---:|:---:|
| Dashboard, Ketersediaan, Penyewaan, Pengembalian | ✅ | ✅ | ✅ |
| Buat penyewaan & catat pembayaran | ✅ | ✅ | ✅ |
| Data Barang (lihat) | ✅ | ✅ | ✅ |
| Tambah/edit barang | ✅ | ✅ | ❌ |
| Hapus barang/pelanggan | ✅ | ❌ | ❌ |
| Pelanggan (tambah/edit) | ✅ | ✅ | ✅ |
| Laporan | ✅ | ✅ | ❌ |
| Pengaturan | ✅ | ✅ | ❌ |
| Pengguna | ✅ | ❌ | ❌ |
| Muat ulang data demo | ✅ | ❌ | ❌ |

Pembatasan ini dicek **di UI dan di server** (Netlify Function + Apps Script), bukan hanya menyembunyikan menu.

---

## 2. Arsitektur

```
Browser (React + Vite + Tailwind)
        │  fetch /api/*
        ▼
Netlify Function  (netlify/functions/api.mjs)
  • verifikasi token sesi (HMAC-SHA256, 12 jam)
  • cek peran di server
  • meneruskan permintaan + secret ke Apps Script
        │  HTTPS POST
        ▼
Google Apps Script Web App (apps-script/Code.gs)
  • validasi & aturan bisnis (stok, denda, ID)
  • LockService agar tidak bentrok saat menulis
  • hash password SHA-256 + salt
        │
        ▼
Google Sheets (Pengguna, Pelanggan, Barang, Sewa,
DetailSewa, Pembayaran, Pengembalian, Pengaturan)
```

**Kenapa bukan PHP + MySQL?**
Modul menyebut PHP/MySQL, tetapi Netlify (hosting gratis yang dipilih) tidak menjalankan PHP dan tidak menyediakan MySQL. Supaya tetap online gratis tanpa server sendiri, dipakai:

- React statis → Netlify,
- Netlify Functions (Node.js) sebagai API,
- Google Sheets sebagai basis data (mudah dilihat/diedit dosen, tanpa biaya).

Struktur data, relasi, aturan bisnis, dan alur CRUD dari modul tetap dipertahankan. Perbedaan ini sengaja didokumentasikan di sini dan bisa dilampirkan di laporan.

---

## 3. Menjalankan secara lokal (mode demo)

Mode demo menyimpan semua data di `localStorage` browser — **tidak perlu** Google Sheets.

```bash
cd jenggala-adventure
npm install
copy .env.example .env.local      # Windows
# atau: cp .env.example .env.local  (macOS/Linux)
npm run dev
```

Buka `http://localhost:5173`, klik salah satu akun demo, lalu masuk.

> `.env.local` berisi `VITE_USE_MOCK=true` dan **tidak boleh** dipakai untuk produksi. File ini sudah di-ignore oleh git.

Perintah lain:

```bash
npm run build     # build produksi ke folder dist/
npm run preview   # cek hasil build secara lokal
npm run lint      # oxlint
```

---

## 4. Setup produksi (Netlify + Google Sheets)

Urutan yang disarankan: **Sheets → Apps Script → GitHub → Netlify → domain**.

### Langkah 1 — Siapkan Google Spreadsheet

1. Buka [sheets.new](https://sheets.new) dan buat spreadsheet baru, misal **“Jenggala Adventure DB”**.
2. Jangan membuat sheet manual — Apps Script akan membuat semua sheet dan header otomatis.

### Langkah 2 — Pasang Apps Script

1. Di spreadsheet: **Extensions → Apps Script**.
2. Hapus isi `Code.gs` default, lalu **tempel seluruh isi** `apps-script/Code.gs` dari repo ini.
3. Simpan (Ctrl/Cmd + S).
4. Jalankan fungsi **`setup`** sekali:
   - pilih fungsi `setup` di toolbar, klik **Run**;
   - izinkan akses (Review permissions → pilih akun → Allow).
5. Buka **Execution log**. Di sana tercetak:

   ```
   SHEET_API_SECRET: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

   **Catat nilai ini** — nanti dipasang sebagai environment variable di Netlify.

   Jika ingin menentukan sendiri: **Project Settings → Script Properties → Add property**
   `SHEET_API_SECRET` = string acak panjang.

6. Deploy: **Deploy → New deployment → Web app**
   - Description: `Jenggala API v1`
   - **Execute as: Me**
   - **Who has access: Anyone** ← wajib, karena Netlify memanggil tanpa login Google
   - Klik **Deploy**, lalu salin **URL** yang berakhiran `/exec`.

> Setiap kali `Code.gs` diubah, buka **Deploy → Manage deployments → Edit (pensil) → Version: New version → Deploy**. Tanpa ini, URL `/exec` masih menjalankan kode lama.

Cek cepat: buka URL `/exec` di browser. Harus muncul JSON:

```json
{"ok":true,"service":"Jenggala Adventure API","message":"Endpoint aktif..."}
```

### Langkah 3 — Upload ke GitHub

Dari folder `jenggala-adventure`:

```bash
git init
git add .
git commit -m "Jenggala Adventure — sistem persewaan alat camping"
git branch -M main
```

Buat repository baru di GitHub (jangan centang “Add a README”), lalu:

```bash
git remote add origin https://github.com/USERNAME/jenggala-adventure.git
git push -u origin main
```

Pastikan `node_modules`, `dist`, dan `.env.local` **tidak** ikut ter-commit (sudah diatur `.gitignore`).

### Langkah 4 — Deploy ke Netlify

1. Masuk [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Pilih **GitHub** → izinkan akses → pilih repo `jenggala-adventure`.
3. Netlify membaca `netlify.toml`, jadi biarkan:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Sebelum deploy, buka **Site configuration → Environment variables** dan tambahkan:

   | Key | Nilai |
   |---|---|
   | `SHEET_API_URL` | URL Web App Apps Script yang berakhiran `/exec` |
   | `SHEET_API_SECRET` | secret dari langkah 2 |
   | `SESSION_SECRET` | string acak panjang (min. 32 karakter) |

   **Jangan** menambahkan `VITE_USE_MOCK` di Netlify. Kalau di-set `true`, aplikasi akan memakai localStorage dan tidak menyentuh Google Sheets.

   Contoh membuat `SESSION_SECRET`:

   ```powershell
   # PowerShell
   [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
   ```

   ```bash
   # Node.js
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

5. Klik **Deploy**. Tunggu sampai status **Published**.

### Langkah 5 — Atur nama subdomain

1. Buka site → **Domain management → Options → Edit site name**.
2. Ganti menjadi `jenggala-adventure` (kalau masih tersedia).
3. Situs aktif di **https://jenggala-adventure.netlify.app**.

Jika nama itu sudah dipakai akun lain, tambahkan variasi, misal `jenggala-adventure-ptsd` atau `jenggala-adventure-app`.

### Alternatif — deploy lewat Netlify CLI (dipakai untuk situs demo ini)

Cara ini tidak butuh repo GitHub; kode langsung diunggah dari laptop.

```powershell
npm install -g netlify-cli   # sekali saja
netlify login                # buka browser, klik Authorize
netlify sites:create --name jenggala-adventure
netlify env:set SHEET_API_URL "https://script.google.com/macros/s/xxxx/exec"
netlify env:set SHEET_API_SECRET "secret-dari-setup"
netlify env:set SESSION_SECRET "string-acak-panjang"
netlify deploy --build --prod
```

Kalau kode diubah, cukup jalankan `netlify deploy --build --prod` lagi.

> Catatan: situs baru Netlify bisa berstatus **Production visibility: Private** sehingga pengunjung diminta login Netlify. Ubah di **Project configuration → General → Visitor access → Edit visibility → Public**.

### Langkah 6 — Uji produksi

1. Buka situs Netlify → login `pemilik` / `jenggala123`.
2. Pastikan badge di footer berbunyi **“Data tersimpan di Google Sheets”** (bukan “Mode demo lokal”).
3. Tambah pelanggan, buat penyewaan, catat pembayaran, proses pengembalian, lalu cek baris baru muncul di spreadsheet.
4. Coba login sebagai `staf` — menu Laporan/Pengguna/Pengaturan harus hilang dan akses langsung ke URL-nya ditolak.

---

## 5. Environment variables

| Variabel | Dipakai di | Wajib | Keterangan |
|---|---|:---:|---|
| `SHEET_API_URL` | Netlify Function | ✅ | URL Web App `/exec` |
| `SHEET_API_SECRET` | Netlify Function + Apps Script | ✅ | Harus sama persis |
| `SESSION_SECRET` | Netlify Function | ✅ | Menandatangani token sesi |
| `VITE_USE_MOCK` | Build frontend | ❌ | Hanya untuk lokal; **jangan** di Netlify |

Di Apps Script, `SHEET_API_SECRET` disimpan sebagai **Script Property** (otomatis dibuat oleh `setup()`).

---

## 6. Struktur data di Google Sheets

Satu spreadsheet, delapan sheet. Semua nilai disimpan sebagai teks agar aman dari auto-format Google Sheets.

**Pengguna** — `id_pengguna, nama, username, peran, salt, kata_sandi, aktif`
**Pelanggan** — `id_pelanggan, nama, no_whatsapp, jenis_jaminan, catatan`
**Barang** — `id_barang, nama_barang, kategori, stok_total, harga_per_hari, kondisi, foto, deskripsi, aktif`
**Sewa** — `id_sewa, id_pelanggan, id_pengguna, tgl_sewa, tgl_kembali_rencana, status, total_biaya, catatan`
**DetailSewa** — `id_detail, id_sewa, id_barang, jumlah, harga_per_hari`
**Pembayaran** — `id_bayar, id_sewa, metode, jumlah, tgl_bayar, catatan`
**Pengembalian** — `id_kembali, id_sewa, tgl_kembali, kondisi, denda, detail_kondisi, catatan`
**Pengaturan** — satu baris: `nama_usaha, alamat, telepon, email, jam_operasional, denda_per_hari, template_wa`

Format ID: `USR-001`, `PLG-001`, `BRG-001`, `TRX-0001`, `DTL-0001`, `BYR-0001`, `KMB-0001`.

### Aturan bisnis penting

- **Lama sewa** = `max(1, selisih hari(tgl_sewa, tgl_kembali_rencana))`. Tanggal kembali adalah hari barang diserahkan kembali, bukan hari terakhir menginap.
  Contoh: sewa 5 → 7 = **2 hari**.
- **Ketersediaan** memakai irisan setengah terbuka: `mulaiA < selesaiB && mulaiB < selesaiA`, sehingga barang yang kembali tanggal 7 bisa disewakan lagi tanggal 7.
- **Denda keterlambatan** = `hari terlambat × denda_per_hari × total unit yang disewa`.
- **Denda kerusakan** diisi manual per jenis barang saat pengembalian; total denda = keterlambatan + kerusakan.
- Status sewa tersimpan: `Aktif`, `Selesai`, `Dibatalkan`. Status tampilan **Terlambat** dihitung otomatis bila `Aktif` dan tanggal kembali sudah lewat.
- Status pembayaran dihitung: `Lunas`, `DP`, atau `Belum Bayar`.
- Password disimpan sebagai **SHA-256(salt + password)**; hash tidak pernah dikirim ke browser.
- Token sesi berlaku **12 jam** dan ditandatangani HMAC-SHA256 dengan `SESSION_SECRET`.

---

## 7. Struktur proyek

```
jenggala-adventure/
├─ apps-script/Code.gs          # API + seed + aturan bisnis (tempel ke Apps Script)
├─ netlify/functions/api.mjs    # API gateway Netlify (token, peran, proxy)
├─ netlify.toml                 # build, redirect /api/*, SPA fallback
├─ public/favicon.svg
├─ src/
│  ├─ components/               # Layout, Logo, UI primitives, kalender, gambar
│  ├─ context/                  # Auth, Data, Toast
│  ├─ lib/                      # api client, mock API, seed, aturan sewa, format
│  ├─ pages/                    # 14 layar + 404
│  ├─ App.jsx                   # routing + role guard + lazy loading
│  ├─ main.jsx
│  └─ index.css                 # Tailwind v4 theme + print styles
├─ .env.example
├─ netlify.toml
└─ README.md
```

14 layar sesuai UI showcase: Login, Dashboard, Data Barang, Tambah/Edit Barang, Ketersediaan, Penyewaan, Form Sewa, Detail Sewa, Pengembalian, Pelanggan, Pembayaran, Laporan, Pengguna, Pengaturan.

---

## 8. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| `502 — Respons Apps Script tidak valid` | Web App belum di-deploy dengan akses **Anyone**, URL bukan `/exec`, atau deployment masih versi lama. Buka URL `/exec` di browser untuk memastikan JSON muncul. |
| `Akses ditolak: secret tidak valid` | `SHEET_API_SECRET` di Netlify ≠ Script Property di Apps Script. Samakan nilainya, lalu redeploy function (Netlify → Deploys → Trigger deploy). |
| Login gagal / data kosong | `setup()` belum dijalankan, atau sheet terhapus. Jalankan `setup()` lagi (seed hanya jalan jika sheet Pengguna kosong). |
| Perubahan `Code.gs` tidak berefek | Deploy ulang: **Manage deployments → Edit → New version → Deploy**. |
| `Sesi berakhir` setelah 12 jam | Normal. Login ulang. |
| Function timeout / lambat pertama kali | Cold start Google Apps Script. Coba lagi; Netlify free tier membatasi ±10 detik per request. |
| Badge footer “Mode demo lokal” di Netlify | `VITE_USE_MOCK=true` ikut ter-build. Hapus variabel itu di Netlify, lalu **Clear cache and deploy site**. |
| Foto barang gagal disimpan | Gambar terlalu besar. Aplikasi mengompres ke JPEG, tetapi tetap gunakan foto kecil (< 1 MB). |
| Nama `jenggala-adventure.netlify.app` tidak bisa dipakai | Sudah diambil akun lain. Pilih variasi nama; semua fitur tetap sama. |
| Lupa password Pemilik | Di editor Apps Script, jalankan `resetPassword('pemilik', 'passwordBaru123')` (minimal 6 karakter). Fungsi ini memperbarui hash di sheet Pengguna. |

---

## 9. Catatan & batasan

- Fitur **QRIS otomatis** dan **WhatsApp API** tidak diimplementasikan karena butuh akun/berbayar. Pembayaran QRIS dicatat manual; WhatsApp memakai link `wa.me`.
- Export laporan berupa **CSV** (bisa dibuka di Excel/Google Sheets), bukan PDF.
- Tidak ada portal pelanggan — pelanggan tetap memesan via WhatsApp sesuai modul.
- Data demo memakai tanggal relatif terhadap hari ini, jadi dashboard selalu terlihat “hidup”.
- Aplikasi berjalan di Netlify free tier: 125.000 request function/bulan — cukup untuk demo dan operasional kecil.
- Kode backend (`Code.gs`) memakai `LockService`, jadi dua staf yang menyimpan bersamaan tidak saling menimpa.

---

## 10. Lisensi & kredit

Dibuat untuk tugas **PTS Startup Digital** — studi kasus Jenggala Adventure.
Logo, warna, dan tata letak diadaptasi dari UI Showcase Board yang disediakan.
