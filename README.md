# Portal Pendataan No. HP Siswa (Simpati / by.U)

Aplikasi web modern dan ramah pengguna (*user-friendly*) untuk pendataan Nomor HP Siswa Kelas 6 A & 6 B khusus kartu **Telkomsel (Simpati / by.U)**, menggunakan **Vercel** (Frontend), **Google Apps Script / GAS** (Backend API), dan **Google Sheets** (Database).

## Fitur Utama
- **Data Awal 30 Siswa Lengkap**: Mencakup seluruh siswa Kelas 6 A & 6 B (NISN, NIPD, Jenis Kelamin, TTL, Nama Ibu), menjaga angka `0` di depan NISN dan No. HP agar tidak hilang.
- **Keterangan Kartu Simpati / by.U**:
  - Pilihan eksplisit kartu **Simpati** atau **by.U** pada form input.
  - Deteksi awalan otomatis (`0851` menyarankan **by.U**, `0811/0812/0813/0821/0822/0823/0852/0853` menyarankan **Simpati**, serta pengingat ramah jika awalan di luar Telkomsel).
- **Pencarian & Filter Instan**: Cari berdasarkan Nama Siswa, NISN, NIPD, Nama Ibu, atau No. HP; filter per Kelas (6 A / 6 B), Status (Sudah / Belum Input), dan Kartu (Simpati / by.U).
- **Responsif di HP & Laptop**: Tampilan tabel di layar lebar otomatis berubah menjadi kartu ringkas yang mudah disentuh di layar HP.
- **Ekspor CSV**: Unduh rekap terbaru siap buka di Excel tanpa merusak format angka `0` di depan.
- **Mode Demo Lokal**: Sebelum URL Google Apps Script dimasukkan, aplikasi tetap bisa langsung dicoba (data tersimpan di browser).

---

## Struktur Proyek
- `index.html` — Halaman utama aplikasi web
- `styles.css` — Desain responsif & aksesibel
- `app.js` — Logika pencarian, validasi form, deteksi prefix, & sinkronisasi GAS
- `config.js` — Pengaturan judul aplikasi & URL Web App Google Apps Script
- `data/students.js` — Data awal 30 siswa (fallback lokal)
- `data/data_siswa_seed.csv` — File CSV cadangan jika ingin impor manual ke Google Sheets
- `gas/Code.gs` — Kode backend Google Apps Script (siap salin-tempel)
- `vercel.json` — Konfigurasi deployment Vercel

---

## Langkah 1: Setup Database Google Sheets & Google Apps Script (GAS)

1. Buat **Google Sheets** baru di [sheets.new](https://sheets.new).
2. Klik menu **Ekstensi (Extensions) → Apps Script**.
3. Hapus seluruh isi bawaan `Code.gs`, lalu salin-tempel seluruh isi file `gas/Code.gs` dari proyek ini.
4. Klik **Simpan (Ctrl + S)** dan beri nama proyek (misalnya `API Input No HP Siswa`).
5. Pada toolbar atas editor Apps Script, pilih fungsi **`setupSheet`**, lalu klik **Jalankan (Run)**.
   - Jika muncul permintaan izin (*Authorization required*), klik **Review Permissions → pilih akun Google → Advanced → Go to ... (unsafe) → Allow**.
   - Fungsi ini otomatis membuat sheet **`Data_Siswa`** lengkap dengan header, format teks (`@`), dan seluruh **30 data siswa**.
6. Deploy sebagai Web App:
   - Klik tombol **Terapkan (Deploy) → Deployment baru (New deployment)**.
   - Klik ikon gerigi di samping *Select type*, pilih **Aplikasi web (Web app)**.
   - **Execute as (Jalankan sebagai)**: `Me` (Saya)
   - **Who has access (Yang memiliki akses)**: `Anyone` (Siapa saja)
   - Klik **Deploy**, lalu salin **URL Web App** (berakhiran `/exec`).

---

## Langkah 2: Hubungkan Frontend ke GAS

Buka file `config.js` lalu tempel URL Web App GAS Anda:

```js
export const APP_CONFIG = {
  APP_TITLE: 'Pendataan No. HP Siswa',
  APP_SUBTITLE: 'Kelas 6 A & 6 B • Khusus Kartu Simpati / by.U',
  GAS_WEB_APP_URL: 'https://script.google.com/macros/s/ISI_ID_DEPLOYMENT_ANDA/exec',
};
```

> **Tip:** Anda juga bisa menguji URL GAS langsung dari browser dengan mengklik tombol status **Mode Demo Lokal** di pojok kanan atas aplikasi.

---

## Langkah 3: Deploy ke Vercel

### Cara A — Lewat GitHub (Disarankan)
1. Push folder proyek ini ke repository GitHub Anda.
2. Buka [vercel.com](https://vercel.com), klik **Add New → Project**.
3. Pilih repository tersebut, biarkan pengaturan build default (*Framework Preset: Other*), lalu klik **Deploy**.

### Cara B — Lewat Vercel CLI
Jalankan di terminal dari folder proyek:
```bash
npx vercel
```
Ikuti petunjuk di layar, dan untuk production:
```bash
npx vercel --prod
```
