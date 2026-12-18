# BayarKita — Aplikasi Simulasi Pembayaran Tagihan Multi-Layanan & Pulsa

Aplikasi web **Single Page Application (SPA)** simulasi pembayaran tagihan multi-layanan, biaya kuliah/SPP, serta pengisian pulsa & paket data berbasis **HTML5, CSS3, dan Vanilla JavaScript (ES6+)** tanpa backend/database nyata.

> **Catatan Simulasi:** Seluruh data pelanggan, saldo dompet, nomor Virtual Account, QRIS, kode pembayaran teller, status **Lunas**, tema, profil demo, dan riwayat transaksi disimpan secara lokal di browser menggunakan **`localStorage`**. Tidak ada transaksi uang asli maupun koneksi ke server backend eksternal.

---

## Identitas Mahasiswa

| Keterangan | Detail |
| :--- | :--- |
| **Nama** | Muhamad Fahrizal |
| **NIM** | `231011402215` (NIM Ganjil) |
| **Kelas** | `07TPLE016` |
| **Mata Kuliah** | Pemrograman Web II (UAS) |
| **Fokus Responsivitas** | **Desktop (1280px–1440px+)** — tetap responsif penuh di Tablet & Mobile |

---

## Link Demo & Repositori

- **Live Demo (GitHub Pages):** [https://fahrizal-tech.github.io/bayarkita/](https://fahrizal-tech.github.io/bayarkita/)
- **Repositori GitHub:** [https://github.com/fahrizal-tech/bayarkita](https://github.com/fahrizal-tech/bayarkita)
- **Video Demo YouTube (maks. 5 menit):** [https://youtu.be/aGzYLEizMUg](https://youtu.be/aGzYLEizMUg)

---

## Fitur Utama

### 1. Dashboard / Beranda
- Sapaan dinamis sesuai waktu (*Selamat pagi/siang/sore/malam*) dan tanggal hari ini.
- Kartu saldo dompet simulasi dengan toggle tampil/sembunyi saldo & modal **Top Up Saldo** (pilihan cepat + input custom).
- Statistik ringkas: pengeluaran bulan ini dan total transaksi.
- Quick access Neo-Bento ke 6 layanan, strip informasi promo, daftar 5 aktivitas transaksi terakhir, serta panel **Pintasan Data Uji**.

### 2. Bayar Tagihan Multi-Layanan
- Tab kategori interaktif: **Listrik (PLN)**, **Air (PDAM)**, **Internet & WiFi**, dan **Seminar / Event**.
- Validasi real-time & on-submit (8–12 digit angka untuk tagihan umum; alfanumerik 6–20 karakter untuk Seminar/Event).
- Tombol **Contoh Nomor Uji** (*quick-fill*) di setiap kategori agar mudah diuji saat demonstrasi.

### 3. Biaya Kuliah / SPP (Fitur Unggulan)
- **Mode NIM** (tepat 12 digit angka): menampilkan identitas mahasiswa & tabel cicilan 1 semester (No, Deskripsi, Jumlah, Status Lunas/Belum Lunas, Checkbox). Mendukung multi-select checkbox dengan auto-total real-time dan tombol **Pilih Semua Belum Lunas**.
- **Mode Kode Tagihan**: pencarian kode tagihan spesifik, termasuk **`986248962486438`** (`Tagihan UTS | Semester 20252 | Belum Lunas`).

### 4. Isi Pulsa & Paket Data
- Pilihan 6 provider Indonesia (**Telkomsel, XL Axiata, Indosat Ooredoo, Tri/3, Smartfren, Axis**).
- Input nomor HP (`08...`, 10–13 digit) dengan **auto-detect provider** dari prefix 4 digit.
- Nominal pulsa (`Rp10.000`, `Rp25.000`, `Rp50.000`, `Rp100.000`, `Rp200.000` + input custom) dan tab **Paket Data** populer per provider dengan kartu preview pesanan.

### 5. Alur Pembayaran & Bukti Struk
- **3 Metode Pembayaran**:
  1. **Virtual Account**: generate nomor VA unik + pilihan bank (BCA, BNI, Mandiri, BRI) + instruksi transfer + tombol salin nomor VA.
  2. **QRIS**: QR code simulasi (`qrcode.js`) + countdown timer **5 menit** (berhenti & reset saat modal ditutup).
  3. **Teller / Kasir**: generate kode pembayaran unik + daftar lokasi/alamat kantor pembayaran simulasi.
- **Struk / Bukti Pembayaran**: ID transaksi, tanggal/waktu, rincian layanan, metode bayar, nominal/denda/admin, total akhir, dan badge **Berhasil**. Mendukung **Cetak Struk** (`@media print` bersih khusus area struk) dan **Download PDF** (`jsPDF`).

### 6. Riwayat Transaksi & Nilai Tambah
- Tabel histori lengkap dari `localStorage`, search box, filter kategori & status, serta grafik pengeluaran per kategori (**Chart.js**).
- **Clear History** dengan modal konfirmasi custom & empty state rapi.
- **Nilai Tambah**: Toggle **Dark/Light Mode** persisten di `localStorage`, **Profil User** (fake login sederhana), serta halaman **Bantuan & FAQ** (accordion + tombol Reset Data Simulasi).

### Penanganan Edge Case & Validasi
- Input kosong, nomor pelanggan bukan 8–12 digit angka, atau kode Seminar/Event tidak alfanumerik.
- NIM bukan 12 digit angka atau tidak terdaftar.
- Kode Tagihan tidak ditemukan.
- Tagihan/cicilan yang sudah **Lunas** (checkbox disabled, tombol bayar nonaktif, dan dicegah di level logic — tidak bisa dibayar dua kali).
- Nomor HP tidak diawali `08`, panjang di luar 10–13 digit, atau prefix tidak dikenali.
- Klik **Bayar Sekarang** tanpa memilih metode pembayaran atau tanpa mencentang minimal 1 cicilan SPP.
- Saldo simulasi tidak mencukupi.
- Seluruh notifikasi & konfirmasi menggunakan toast + modal custom (tanpa `alert()`, `confirm()`, atau `prompt()`).

---

## Teknologi & Library CDN

- **HTML5 Semantik** (aksesibel: ARIA, label form, skip link, navigasi keyboard)
- **CSS3** (Flexbox, Grid, Custom Properties, Light/Dark Mode, `@media print`)
- **Vanilla JavaScript (ES6+)**
- [Google Fonts](https://fonts.google.com/) — `Space Grotesk` & `Plus Jakarta Sans`
- [Tailwind CSS CDN](https://cdn.tailwindcss.com)
- [Font Awesome 6](https://fontawesome.com)
- [qrcode.js](https://davidshimjs.github.io/qrcodejs/) — generator QR Code QRIS
- [jsPDF](https://github.com/parallax/jsPDF) — ekspor struk pembayaran ke PDF
- [Chart.js](https://www.chartjs.org/) — grafik pengeluaran per kategori

---

## Daftar Data Uji (Dummy)

### Tagihan Umum & Biaya Kuliah / SPP

| Layanan | Kode / Nomor Uji | Nama / Deskripsi | Status Awal |
| :--- | :--- | :--- | :--- |
| **PLN** | `512345678901` | Budi Santoso (R1M / 900 VA) | Belum Lunas |
| **PLN** | `512345678902` | Siti Rahmawati (R1 / 1300 VA, + denda) | Belum Lunas |
| **PLN** | `512345678903` | Ahmad Fauzi (R2 / 2200 VA, + denda) | Belum Lunas |
| **PLN** | `512345678904` | Dewi Lestari (R1 / 900 VA) | **Lunas** |
| **PLN** | `512345678905` | Rudi Hartono (B1 / 3500 VA, + denda) | Belum Lunas |
| **PDAM** | `3010020031` | Hendra Wijaya (Tirta Jaya) | Belum Lunas |
| **PDAM** | `3010020032` | Rina Kurniawati (Tirta Benteng, + denda) | Belum Lunas |
| **PDAM** | `3010020033` | Agus Pratama (Tirta Jaya) | **Lunas** |
| **Internet** | `1211004501` | M. Rizky Ramadhan (IndiHome 50 Mbps) | Belum Lunas |
| **Internet** | `1211004502` | Nadia Putri (Biznet 100 Mbps, + denda) | Belum Lunas |
| **Internet** | `1211004503` | Dimas Saputra (First Media 30 Mbps) | **Lunas** |
| **Seminar/Event** | `SEM2026WEB01` | Fajar Nugroho — Seminar Web & AI 2026 | Belum Lunas |
| **Seminar/Event** | `EVT2026UIX02` | Alya Azzahra — Workshop UI/UX | Belum Lunas |
| **Seminar/Event** | `CONF2026CYB3` | Bagas Setiawan — Cyber Security Bootcamp | **Lunas** |
| **SPP (NIM Utama)** | `231011402215` | Dicky Darmawan — Teknik Informatika (7 cicilan) | Campuran |
| **SPP (NIM)** | `231011401102` | Nabila Maharani — Sistem Informasi (7 cicilan) | Campuran |
| **SPP (NIM)** | `231011403399` | Reza Mahendra — Manajemen (6 cicilan) | Campuran |
| **Kode Tagihan** | `986248962486438` | `Tagihan UTS \| Semester 20252` | Belum Lunas |
| **Kode Tagihan** | `986248962486512` | `Tagihan UAS \| Semester 20252` (+ denda) | Belum Lunas |
| **Kode Tagihan** | `986248962486789` | `Tagihan Registrasi Ulang \| Semester 20252` | **Lunas** |

### Contoh Prefix & Nomor Uji Operator (Pulsa & Paket Data)

| Provider | Contoh Prefix | Nomor Uji Cepat |
| :--- | :--- | :--- |
| **Telkomsel** | `0811, 0812, 0813, 0821, 0822, 0823, 0851–0853` | `081234567890` |
| **XL Axiata** | `0817, 0818, 0819, 0859, 0877, 0878` | `081812345678` |
| **Indosat Ooredoo** | `0814, 0815, 0816, 0855–0858` | `085712345678` |
| **Tri (3)** | `0895, 0896, 0897, 0898, 0899` | `089612345678` |
| **Smartfren** | `0881–0889` | `088212345678` |
| **Axis** | `0831, 0832, 0833, 0838` | `083812345678` |

---

## Cara Menjalankan Aplikasi

Tidak memerlukan instalasi `npm` atau server backend:

1. **Langsung di Browser:** klik dua kali / buka file **`index.html`** di browser modern (Chrome, Edge, Firefox, atau Safari).
2. **Atau via Live Server VS Code:** buka folder proyek di VS Code, klik kanan `index.html` → **Open with Live Server**.
3. Pastikan perangkat terhubung ke internet agar library CDN dapat dimuat.

---

## Screenshot Tampilan

### Desktop — Dashboard
![Desktop Dashboard](screenshots/desktop-dashboard.png)

### Desktop — Biaya Kuliah / SPP
![Desktop SPP](screenshots/desktop-spp.png)

### Tampilan Mobile
![Mobile View](screenshots/mobile-view.png)

> *Catatan: simpan tangkapan layar aplikasi di folder `screenshots/` dengan nama file di atas.*

---

## Keamanan & Privasi

- **HTTPS Enforced** aktif pada GitHub Pages.
- **Content Security Policy (CSP)** di `index.html` membatasi sumber script, style, font, dan gambar hanya ke domain resmi (`'self'` dan CDN tepercaya), serta memblokir `object-src`.
- **Referrer Policy (`no-referrer`)** mencegah kebocoran URL/referrer saat memuat resource eksternal.
- **Proteksi XSS**: seluruh teks dinamis yang dirender ke DOM melewati `Utils.escapeHtml()`.
- **Bebas rahasia**: tidak ada API key, token, password, `eval()`, `new Function()`, maupun `document.write()`.
- **`.gitignore` & `.nojekyll`**: menjaga repositori tetap bersih dan menyajikan aset statis langsung di GitHub Pages.

---

## Struktur Folder

```text
.
├── .gitignore                 # Mengecualikan file OS/editor/.env/zip/naskah lokal
├── .nojekyll                  # Menonaktifkan Jekyll di GitHub Pages
├── index.html                 # Layout SPA, CSP, navigasi semantik, section & modal
├── css/
│   └── style.css              # Design tokens, tema Neo-Bento, dark mode, @media print
├── js/
│   ├── data.js                # Dataset simulasi Indonesia & mapping prefix operator
│   ├── utils.js               # Formatter, validator regex, generator kode, toast, jsPDF
│   └── app.js                 # Routing SPA, state localStorage, rendering & alur bayar
├── screenshots/               # Folder tangkapan layar dokumentasi (desktop & mobile)
│   ├── desktop-dashboard.png
│   ├── desktop-spp.png
│   └── mobile-view.png
└── README.md                  # Dokumentasi proyek
```
