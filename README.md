# BayarKita — Simulasi Pembayaran Tagihan Multi-Layanan & Pulsa

Aplikasi web **Single Page Application (SPA)** simulasi pembayaran tagihan multi-layanan, biaya kuliah/SPP, serta pengisian pulsa & paket data berbasis **HTML5, CSS3, dan Vanilla JavaScript (ES6+)** tanpa backend/database nyata. Seluruh state, saldo simulasi, status pembayaran lunas, preferensi tema, dan riwayat transaksi tersimpan secara persisten di **`localStorage`**.

Dibuat untuk memenuhi tugas **UAS Pemrograman Web II**.

---

## Cara Menjalankan

Tidak memerlukan instalasi `npm`, build tool, maupun server backend:

1. Unduh atau clone repositori/folder proyek ini.
2. Buka file **`index.html`** langsung menggunakan browser modern (Chrome, Edge, Firefox, atau Safari).
3. Pastikan perangkat terhubung ke internet agar CDN (Tailwind CSS, Font Awesome 6, `qrcode.js`, `jsPDF`, `Chart.js`, dan Google Fonts) dapat dimuat dengan optimal.

---

## Link Demo

- **Live Demo (GitHub Pages):** [https://fahrizal-tech.github.io/bayarkita/](https://fahrizal-tech.github.io/bayarkita/)
- **Repositori GitHub:** [https://github.com/fahrizal-tech/bayarkita](https://github.com/fahrizal-tech/bayarkita)

---

## Fitur Utama

1. **Dashboard / Beranda**
   - Kartu saldo simulasi dengan fitur sembunyikan/tampilkan saldo & modal **Top Up Saldo** (nominal cepat + custom).
   - Kartu statistik ringkas: total transaksi dan pengeluaran bulan ini.
   - Quick access ke 6 kategori layanan dan promo banner modern.
   - Daftar 5 aktivitas transaksi terakhir dengan tombol lihat/cetak ulang struk.
   - Panel **Data Uji Cepat** untuk memudahkan demonstrasi.
2. **Bayar Tagihan Multi-Layanan**
   - Mendukung **Listrik (PLN)**, **Air (PDAM)**, **Internet & WiFi**, dan **Seminar / Event** dalam tab interaktif.
   - Validasi real-time dan on-submit (8–12 digit angka untuk tagihan umum; alfanumerik untuk Seminar/Event).
   - Contoh nomor uji yang dapat diklik langsung (*quick-fill*).
3. **Biaya Kuliah / SPP (Fitur Unggulan)**
   - **Mode NIM** (validasi tepat 12 digit angka): menampilkan identitas mahasiswa dan tabel cicilan 1 semester dengan checkbox multi-select, auto-total real-time, serta tombol **Pilih Semua Belum Lunas**.
   - **Mode Kode Tagihan**: pencarian kode tagihan spesifik termasuk `986248962486438` (`Tagihan UTS | Semester 20252 | Belum Lunas`).
   - Proteksi pembayaran ganda: item berstatus **Lunas** dinonaktifkan dan dicegah di level logic.
4. **Isi Pulsa & Paket Data**
   - Grid 6 provider Indonesia: **Telkomsel, XL Axiata, Indosat Ooredoo, Tri (3), Smartfren, Axis**.
   - Deteksi provider otomatis dari prefix nomor HP (`08xx`, 10–13 digit).
   - Pilihan nominal pulsa (`Rp10.000`, `Rp25.000`, `Rp50.000`, `Rp100.000`, `Rp200.000` + custom input).
   - Tab **Paket Data** populer per provider + kartu preview pesanan real-time.
5. **Alur Pembayaran Lengkap (3 Metode)**
   - **Virtual Account**: generate nomor VA unik + pilihan bank (BCA, BNI, Mandiri, BRI) + tombol salin + instruksi transfer.
   - **QRIS**: QR code simulasi via `qrcode.js` + countdown timer **5 menit** (berhenti & reset saat modal ditutup).
   - **Teller / Kasir**: generate kode pembayaran unik + daftar lokasi kantor/mitra pembayaran.
6. **Bukti Pembayaran / Struk**
   - Menampilkan ID transaksi, tanggal/waktu, detail pelanggan/layanan, metode bayar, rincian nominal/denda/admin, total akhir, dan badge **Berhasil**.
   - Tombol **Cetak Struk** (`window.print()` dengan `@media print` bersih khusus area struk).
   - Tombol **Download PDF** menggunakan `jsPDF`.
7. **Riwayat Transaksi & Visualisasi**
   - Tabel histori lengkap dari `localStorage` dengan search box, filter kategori, dan filter status.
   - Grafik pengeluaran per kategori menggunakan **Chart.js**.
   - Tombol **Clear History** dengan modal konfirmasi custom (tanpa `alert()`, `confirm()`, atau `prompt()`).
8. **Nilai Tambah**
   - Toggle **Dark / Light Mode** persisten di `localStorage`.
   - **Profil User** (fake login sederhana) & **Bantuan / FAQ** (accordion + tombol Reset Data Simulasi).

---

## Data Simulasi Uji Cepat

| Layanan | Kode / Nomor Uji | Keterangan |
| :--- | :--- | :--- |
| **SPP (Mode NIM)** | `231011402215` | Dicky Darmawan — Teknik Informatika (7 cicilan) |
| **SPP (Kode Tagihan)** | `986248962486438` | `Tagihan UTS \| Semester 20252 \| Belum Lunas` |
| **Listrik (PLN)** | `512345678902` | Siti Rahmawati (ada denda keterlambatan) |
| **Listrik (PLN)** | `512345678904` | Dewi Lestari (sudah **Lunas**) |
| **Air (PDAM)** | `3010020031` | Hendra Wijaya — PDAM Tirta Jaya |
| **Internet** | `1211004501` | M. Rizky Ramadhan — IndiHome Fiber |
| **Seminar / Event** | `SEM2026WEB01` | Seminar Nasional Web & AI 2026 |
| **Pulsa Telkomsel** | `081234567890` | Auto-detect Telkomsel |

---

## Screenshot

### Tampilan Desktop (1280px – 1440px+)
![Screenshot Desktop](./screenshots/desktop-preview.png)
> *Placeholder: simpan screenshot desktop Anda di `screenshots/desktop-preview.png`.*

### Tampilan Mobile (375px – 430px)
![Screenshot Mobile](./screenshots/mobile-preview.png)
> *Placeholder: simpan screenshot mobile Anda di `screenshots/mobile-preview.png`.*

---

## Keamanan & Privasi

Aplikasi ini dirancang murni sisi klien (*client-side static SPA*) sehingga aman dipublikasikan di GitHub Pages:

- **HTTPS Enforced** aktif pada GitHub Pages.
- **Content Security Policy (CSP)** membatasi sumber script, style, font, dan gambar hanya ke domain resmi (`self` dan CDN tepercaya), serta memblokir `object-src`.
- **Referrer Policy (`no-referrer`)** mencegah kebocoran URL/referrer saat memuat resource eksternal.
- **Proteksi XSS**: seluruh data dinamis yang dirender ke DOM melewati sanitasi `Utils.escapeHtml()`.
- **Bebas rahasia**: tidak ada API key, token, password, `eval()`, maupun koneksi backend nyata.
- **`.gitignore` & `.nojekyll`**: mencegah file lingkungan/rahasia ter-commit dan memastikan file statis disajikan langsung oleh GitHub Pages.

---

## Struktur Folder

```text
.
├── .gitignore          # Mencegah file OS/editor/.env/kunci rahasia ter-commit
├── .nojekyll           # Menyajikan aset statis langsung di GitHub Pages
├── index.html          # Kerangka SPA, CSP, navigasi semantik, section & modal
├── css/
│   └── style.css       # Custom properties, tema pine-emerald, dark mode, @media print
├── js/
│   ├── data.js         # Dataset dummy realistis Indonesia & mapping prefix operator
│   ├── utils.js        # Formatter, validator regex, generator kode, toast, jsPDF
│   └── app.js          # Routing SPA, state localStorage, rendering & alur transaksi
└── README.md           # Dokumentasi proyek
```

---

## Teknologi

- HTML5 Semantik & ARIA Accessibility
- CSS3 (Flexbox, Grid, Custom Properties, `@media print`)
- Vanilla JavaScript (ES6+)
- [Tailwind CSS CDN](https://cdn.tailwindcss.com)
- [Font Awesome 6](https://fontawesome.com)
- [qrcode.js](https://davidshimjs.github.io/qrcodejs/)
- [jsPDF](https://github.com/parallax/jsPDF)
- [Chart.js](https://www.chartjs.org/)
