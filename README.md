<h1 align="center">REST API</h1>

<p align="center">
  Satu API key untuk banyak endpoint: downloader, AI, tools, dan search.<br>
  Dibangun dengan Node.js, Express, EJS, dan MongoDB.
</p>

<p align="center">
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A5%2016-2b4bff?style=flat-square">
  <img alt="Express" src="https://img.shields.io/badge/express-4.x-10131c?style=flat-square">
  <img alt="MongoDB" src="https://img.shields.io/badge/mongodb-mongoose%205-12a06b?style=flat-square">
  <img alt="License" src="https://img.shields.io/badge/license-ISC-ff5a36?style=flat-square">
</p>

---

## Isi

- [Fitur](#fitur)
- [Tampilan baru](#tampilan-baru)
- [Mulai cepat](#mulai-cepat)
- [Konfigurasi](#konfigurasi)
- [Cara pakai API](#cara-pakai-api)
- [Struktur proyek](#struktur-proyek)
- [Deploy](#deploy)
- [Kredit](#kredit)

## Fitur

- Pendaftaran dengan verifikasi email, login, dan API key per pengguna.
- Empat kategori endpoint: **Downloader**, **AI**, **Tools**, **Search**.
- Dashboard pengguna untuk melihat API key, pemakaian, dan dokumentasi endpoint.
- Panel admin/owner: pengguna, endpoint, grafik pemakaian, dan backup.
- Batas harian per pengguna yang direset otomatis tiap pukul 00.00 WIB.
- Rate limit global dan kompresi respons.

## Tampilan baru

Seluruh aplikasi memakai desain yang seragam tanpa framework tambahan: halaman publik (beranda, login, daftar) dan halaman dalam (dashboard, kategori, endpoint, pengguna, backup).

| Elemen | Perilaku |
| --- | --- |
| Loading | Progress bar di atas halaman dan layar pembuka dengan teks status. |
| Kerangka loading | Kerangka berkilau (*skeleton*) tampil sebentar, lalu diganti konten asli. |
| Background interaktif | Di login dan daftar, titik-titik latar bergeser dan membesar mengikuti kursor, ditambah cahaya lembut yang menyusul gerakan mouse. |
| Klik mouse | Setiap klik atau ketukan memunculkan cincin gelombang, percikan, dan riak di dalam tombol. |
| Form | Validasi langsung, indikator kekuatan password, tombol tampil/sembunyi password, dan status loading saat dikirim. |
| Kartu | Efek miring 3D yang halus saat kursor bergerak di atas kartu. |
| Tema terang/gelap | Satu pengaturan untuk semua halaman, disimpan di `localStorage.theme`. Memilih gelap di dashboard membuat login, daftar, dan beranda ikut gelap setelah logout, dan sebaliknya. Belum pernah memilih: mengikuti tema perangkat. Pergantian tema memakai efek tetesan yang melebar dari tombol. |
| Liquid glass | Sidebar, header, kartu, dropdown, dan modal di dashboard berbahan kaca buram dengan kilau yang mengikuti kursor, latar cahaya yang bergerak pelan, dan kartu statistik yang miring 3D. |
| Gestur | Hover dan tekan dengan efek pegas, tombol yang sedikit tertarik ke kursor, pil navigasi cair di sidebar, geser dari tepi kiri untuk membuka sidebar di layar sentuh. |
| Panel sapaan | Gambar latar dengan efek parallax, lensa yang lebih hidup, dan sorotan cahaya yang mengikuti kursor. Teks diketik, angka menghitung naik, garis grafik digambar, dan donat menyapu saat halaman dimuat. |
| Warna kartu | Ikon statistik dan kartu di panel sapaan diseragamkan menjadi biru. Segmen donat memakai nuansa biru. |
| Masuk ke dashboard | Setelah menekan Masuk, layar berubah ke warna dashboard dari posisi tombol, lalu dashboard terbuka seperti iris dari titik yang sama. |
| Kerangka loading di dashboard | Setiap panel menampilkan placeholder berkilau sebelum data tampil, lalu muncul berurutan. Perpindahan antar halaman juga memakai transisi halus dan progress bar. |
| Anti-salin | Teks tidak bisa diblok lewat klik dua kali atau tarik mouse. Yang tetap bisa disalin: kolom isian, blok kode, API key, dan hasil request. Untuk area lain, tambahkan class `selectable`. Ini hanya pembatas kenyamanan, bukan perlindungan keamanan. |
| Aksesibilitas | Mendukung `prefers-reduced-motion`, fokus keyboard terlihat, dan tetap berfungsi tanpa JavaScript. |

File terkait:

```
assets/css/fx.css        # desain halaman publik (loader, skeleton, ripple, tema gelap)
assets/js/fx.js          # logika halaman publik (background kursor, klik, validasi form)
assets/js/theme.js       # tema terang/gelap bersama semua halaman
assets/css/glass.css     # lapisan liquid glass untuk halaman dalam
assets/js/glass.js       # skeleton, gestur, ripple, transisi untuk halaman dalam
assets/img/dash-bg.jpg   # gambar latar panel sapaan dashboard
views/home.ejs           # beranda
views/login.ejs          # halaman masuk
views/signup.ejs         # halaman daftar
views/layouts/fx-*.ejs   # potongan bersama (head, loader, background, logo, tombol tema)
views/admin/menu.ejs     # memuat glass.css/js dan tema untuk semua halaman dalam
```

Halaman publik baru: sertakan `fx-head`, `fx-chrome`, dan `fx-bg`, lalu muat `/js/fx.js`. Bungkus konten asli dengan `.fx-real` dan kerangkanya dengan `.fx-skeleton`. Halaman dalam baru cukup menyertakan `admin/menu` seperti halaman yang sudah ada; efeknya aktif otomatis.

## Mulai cepat

Prasyarat: Node.js 16 atau lebih baru dan sebuah database MongoDB (Atlas atau lokal).

```bash
git clone https://github.com/LazarBasicCode/RestFour.git
cd RestFour
npm install
# edit settings.js (lihat bagian Konfigurasi)
npm start
```

Server berjalan di `http://localhost:8080` (atau sesuai `PORT`).

Membuat akun owner pertama:

```bash
node buat-owner.js USERNAME PASSWORD
```

## Konfigurasi

Semua pengaturan ada di `settings.js`.

| Variabel | Fungsi |
| --- | --- |
| `creator` | Nama yang muncul di respons API. |
| `MONGO_DB_URI` | Alamat koneksi MongoDB. |
| `ACTIVATION_TOKEN_SECRET` | Kunci rahasia token aktivasi email. |
| `your_email`, `email_password` | Akun pengirim email verifikasi (gunakan *app password*). |
| `limitCount` | Batas pemakaian harian pengguna biasa. |
| `ownerEmail` | Email yang mendapat akses menu Owner. |

> **Penting:** jangan menyimpan kredensial asli di repositori. Gunakan variabel lingkungan atau file yang masuk `.gitignore`. Jika kredensial pernah ter-commit, anggap sudah bocor dan buat yang baru (ganti password database dan secret).

## Cara pakai API

Setelah mendaftar dan login, API key ada di dashboard.

```bash
curl "http://localhost:8080/api/search/gempa?apikey=KUNCI_KAMU"
```

Contoh respons:

```json
{
  "status": true,
  "creator": "REST API",
  "result": { "...": "..." }
}
```

Kode galat umum:

| Status | Arti |
| --- | --- |
| `403` | API key tidak ada atau tidak valid. |
| `429` | Terlalu banyak permintaan. |
| `503` | Layanan sedang diperbaiki. |

Dokumentasi tiap endpoint tersedia setelah login di `/downloader`, `/ai`, `/tools`, dan `/search`.

## Struktur proyek

```
.
├── index.js            # titik masuk server
├── settings.js         # konfigurasi
├── routes/             # api, users, beranda, admin
├── views/              # template EJS
│   └── layouts/        # potongan tampilan bersama
├── assets/             # CSS, JS, gambar
├── lib/                # auth, email, scraper, util
└── MongoDB/            # koneksi, skema, fungsi data
```

## Deploy

Proyek menyertakan `Dockerfile`, `Procfile`, dan konfigurasi Replit, jadi bisa dijalankan di Docker, Railway, Heroku, Replit, atau VPS biasa. Pastikan variabel `PORT` dan alamat MongoDB sudah diatur di platform yang dipakai.

## Kredit

Proyek ini dikembangkan dari karya [Zeeoneofc](https://github.com/zeeoneofficial). Terima kasih juga kepada Zahir, Eka, Loli Killer, Rynz, Creative Team, dan Danzzcoding.

Lisensi: ISC.
