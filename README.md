<div align="center">

<img src="docs/banner.svg" alt="RestFour" width="100%">

<img src="docs/typing.svg" alt="API key per pengguna, limit harian otomatis" width="760">

<br>

<img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A5%2018-3c873a?style=for-the-badge&logo=node.js&logoColor=white">
<img alt="Express" src="https://img.shields.io/badge/express-4.x-111827?style=for-the-badge&logo=express&logoColor=white">
<img alt="MongoDB" src="https://img.shields.io/badge/mongodb-atlas-12a06b?style=for-the-badge&logo=mongodb&logoColor=white">
<img alt="Auth" src="https://img.shields.io/badge/password-bcrypt-2b4bff?style=for-the-badge">
<img alt="License" src="https://img.shields.io/badge/license-ISC-ff5a36?style=for-the-badge">

<p>
  <a href="#mulai-cepat"><b>Mulai cepat</b></a> &nbsp;•&nbsp;
  <a href="#fitur"><b>Fitur</b></a> &nbsp;•&nbsp;
  <a href="#cara-pakai-api"><b>Cara pakai API</b></a> &nbsp;•&nbsp;
  <a href="#keamanan"><b>Keamanan</b></a> &nbsp;•&nbsp;
  <a href="#deploy"><b>Deploy</b></a>
</p>

</div>

---

## Sekilas

RestFour adalah REST API siap pakai dengan pendaftaran user, API key, limit harian, akun VIP, dan panel admin. Satu API key dipakai untuk semua endpoint: **Downloader**, **AI**, **Tools**, dan **Search**. Dibangun dengan Node.js, Express, EJS, dan MongoDB.

<div align="center">
  <img src="docs/flow.svg" alt="Alur request: client, gerbang, endpoint, sumber data, dan MongoDB" width="100%">
</div>

Setiap request melewati **gerbang** yang memeriksa API key, status endpoint, akses VIP, dan sisa limit. Pemakaian dicatat ke MongoDB, sehingga grafik di dashboard selalu terbaru.

## Fitur

| | Fitur | Keterangan |
| :-: | --- | --- |
| 🔑 | **API key per user** | Dibuat otomatis (48 karakter hex), bisa dibuat ulang dari dashboard kalau bocor. |
| 📨 | **Verifikasi email** | Link aktivasi dikirim lewat Gmail, berlaku 30 menit. |
| 📊 | **Limit harian** | Direset otomatis tiap 00.00 WIB. Limit VIP terpisah. |
| 👑 | **Akun VIP** | VIP sementara atau permanen, dan endpoint khusus VIP. |
| 🛠️ | **Panel admin/owner** | Kelola pengguna, status dan biaya endpoint, grafik pemakaian, backup. |
| 🧩 | **4 kategori endpoint** | Downloader, AI, Tools, Search, dengan dokumentasi otomatis per kategori. |
| 🩺 | **Health check** | `GET /health` untuk monitoring dan load balancer. |
| 🎨 | **Tampilan modern** | Liquid glass, tema terang/gelap, skeleton loading, dan efek interaktif. |

## Mulai cepat

Prasyarat: **Node.js 18+** dan database MongoDB (Atlas atau lokal).

```bash
git clone https://github.com/LazarBasicCode/RestFour.git
cd RestFour

cp .env.example .env        # isi nilainya, lihat tabel di bawah
npm install

node buat-owner.js USERNAME PASSWORD   # buat akun Owner (email = OWNER_EMAIL)
npm start                              # http://localhost:8080
```

Jalankan test dengan `npm test`.

<details>
<summary><b>Konfigurasi (.env)</b></summary>

<br>

Semua pengaturan dibaca dari environment variable. `settings.js` hanya memuatnya, tidak berisi rahasia.

| Variabel | Fungsi |
| --- | --- |
| `MONGO_DB_URI` | Alamat koneksi MongoDB (wajib). |
| `SESSION_SECRET` | Kunci penanda cookie sesi (wajib, acak minimal 32 karakter). |
| `ACTIVATION_TOKEN_SECRET` | Kunci token aktivasi email (wajib). |
| `OWNER_EMAIL` | Email yang mendapat akses menu Owner. |
| `EMAIL_USER`, `EMAIL_PASS` | Akun Gmail pengirim dan *App Password* 16 karakter (tanpa spasi). |
| `LIMIT_COUNT`, `LIMIT_VIP` | Batas harian pengguna biasa dan VIP. |
| `CREATOR` | Nama yang muncul di respons API. |
| `PORT` | Port server. |

Buat secret acak:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **Penting:** `.env` sudah ada di `.gitignore`. Jangan pernah meng-commit kredensial. Kalau kredensial pernah ter-commit, anggap sudah bocor dan buat yang baru.

</details>

## Cara pakai API

Setelah mendaftar dan login, API key ada di dashboard.

```bash
# disarankan: lewat header (tidak tercatat di log URL)
curl -H "x-api-key: KUNCI_KAMU" "http://localhost:8080/api/search/gempa"

# alternatif: lewat query string
curl "http://localhost:8080/api/search/gempa?apikey=KUNCI_KAMU"
```

Contoh respons:

```json
{
  "status": true,
  "creator": "RestFour",
  "result": { "...": "..." }
}
```

| Status | Arti |
| :-: | --- |
| `400` | Parameter kurang atau tidak valid. |
| `403` | API key tidak ada atau tidak valid, limit habis, endpoint khusus VIP, atau akun dibanned. |
| `429` | Terlalu banyak permintaan. |
| `502` | Penyedia data sedang tidak tersedia. |
| `503` | Endpoint atau layanan sedang diperbaiki. |

Dokumentasi tiap endpoint tersedia setelah login di `/downloader`, `/ai`, `/tools`, dan `/search`.

## Keamanan

| Area | Yang dilakukan |
| --- | --- |
| 🔐 Password | bcrypt (cost 12). Akun lama dengan SHA-256 otomatis dimigrasi saat login berhasil. |
| 🗝️ API key | `crypto.randomBytes`, 192 bit. Header `x-api-key` didukung, dan user bisa membuat ulang key. |
| 🍪 Sesi | Disimpan di MongoDB (`connect-mongo`), cookie `HttpOnly` + `SameSite=Lax`, `Secure` otomatis di HTTPS. |
| 🛡️ CSRF | Token dicek global untuk semua request POST dari user yang login. |
| 🧱 Header | `helmet` aktif, `X-Powered-By` dimatikan. |
| 🙈 Rahasia | Semua dari `.env`, tidak ada kredensial di kode. |

## Struktur proyek

```
.
├── index.js            # titik masuk server
├── settings.js         # memuat konfigurasi dari .env
├── buat-owner.js       # membuat akun Owner
├── routes/             # api, users, beranda, admin
├── views/              # template EJS
│   └── layouts/        # potongan tampilan bersama
├── public/             # CSS, JS, gambar
├── lib/                # auth, csrf, gate (limit & status endpoint), email, scraper
├── MongoDB/            # koneksi, skema, fungsi data
├── docs/               # gambar animasi untuk README
└── test/               # test (npm test)
```

<details>
<summary><b>Detail tampilan dan animasi</b></summary>

<br>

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
public/css/fx.css        # desain halaman publik (loader, skeleton, ripple, tema gelap)
public/js/fx.js          # logika halaman publik (background kursor, klik, validasi form)
public/js/theme.js       # tema terang/gelap bersama semua halaman
public/css/glass.css     # lapisan liquid glass untuk halaman dalam
public/js/glass.js       # skeleton, gestur, ripple, transisi untuk halaman dalam
public/img/dash-bg.jpg   # gambar latar panel sapaan dashboard
views/home.ejs           # beranda
views/login.ejs          # halaman masuk
views/signup.ejs         # halaman daftar
views/layouts/fx-*.ejs   # potongan bersama (head, loader, background, logo, tombol tema)
views/admin/menu.ejs     # memuat glass.css/js dan tema untuk semua halaman dalam
```

Halaman publik baru: sertakan `fx-head`, `fx-chrome`, dan `fx-bg`, lalu muat `/js/fx.js`. Bungkus konten asli dengan `.fx-real` dan kerangkanya dengan `.fx-skeleton`. Halaman dalam baru cukup menyertakan `admin/menu` seperti halaman yang sudah ada; efeknya aktif otomatis.

</details>

## Deploy

Proyek menyertakan `Dockerfile`, `Procfile`, dan konfigurasi Replit, jadi bisa dijalankan di Docker, Railway, Heroku, Replit, atau VPS biasa. Pastikan variabel lingkungan di platform sudah diisi, dan IP server diizinkan di **Network Access** MongoDB Atlas.

```bash
docker build -t restfour .
docker run -d -p 8080:8080 --env-file .env -e PORT=8080 restfour
```

Image Docker sudah menyertakan `HEALTHCHECK` yang memanggil `/health`.

## Rencana

- [x] Hash password bcrypt dan API key acak
- [x] Sesi di MongoDB dan CSRF global
- [x] Health check dan test dasar
- [ ] Lupa password lewat email
- [ ] Cache hasil endpoint (kurs, cuaca, gempa)
- [ ] Pembayaran VIP otomatis
- [ ] Notifikasi saat limit hampir habis
- [ ] Statistik pemakaian per user

## Kredit

Proyek ini dikembangkan dari karya [Zeeoneofc](https://github.com/zeeoneofficial). Terima kasih juga kepada Zahir, Eka, Loli Killer, Rynz, Creative Team, dan Danzzcoding.

Lisensi: ISC.

<div align="center">
  <img src="docs/wave.svg" alt="" width="100%" height="90">
</div>
