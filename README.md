# PerennialHaven

![React](https://img.shields.io/badge/React-19.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.6-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)

Website katalog digital interaktif untuk **PerennialHaven** yang menyajikan koleksi rangkaian bunga beserta pengalaman eksplorasi model buket 3D secara langsung di browser menggunakan **Three.js**. Proyek ini mengubah katalog statis PDF (`docs/Perennial-Haven-Product-Catalogue.pdf`) menjadi pengalaman web editorial yang minimalis dan interaktif.

---

## Table of Contents

- [Installation Instructions](#installation-instructions)
- [Usage Guide](#usage-guide)
  - [Perintah yang Tersedia](#perintah-yang-tersedia)
  - [Menambahkan Aset & Model 3D](#menambahkan-aset--model-3d)
  - [Pembayaran Online (Midtrans)](#pembayaran-online-midtrans)
- [Features](#features)
- [Contributing](#contributing)

---

## Installation Instructions

### Prasyarat

- **Node.js** v18+ (disarankan v20+)
- **npm** (bawaan Node.js)

### Langkah Instalasi

1. **Clone repositori:**

   ```bash
   git clone https://github.com/AbdillahHamzahAli/Perennial-Haven.git
   cd Perennial-Haven
   ```

2. **Instal dependensi:**

   ```bash
   npm install
   ```

3. **Jalankan server development:**

   ```bash
   npm run dev
   ```

   Buka URL lokal yang ditampilkan Vite di terminal (umumnya `http://localhost:5173`).

---

## Usage Guide

### Perintah yang Tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development Vite dengan hot reload |
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`) tanpa menghasilkan output build |
| `npm run build` | Menjalankan typecheck lalu mem-build aplikasi produksi ke folder `dist/` |
| `npm run preview` | Menjalankan preview lokal dari hasil build `dist/` |
| `npm run test:e2e` | Menjalankan tes end-to-end Playwright pada build produksi di Chrome headless (semua halaman, katalog, 3D viewer, checkout, dan fungsi pembayaran; Midtrans tidak pernah dihubungi). Jika Google Chrome tidak terpasang, jalankan `npx playwright install chromium` lalu `PLAYWRIGHT_CHANNEL=chromium npm run test:e2e` |

### Menambahkan Aset & Model 3D

- **Foto Produk & Galeri:** Simpan di `public/images/products/` dan `public/images/gallery/`, lalu hubungkan melalui `src/data/products.ts` dan `src/data/gallery.ts`.
- **Model 3D Eksternal (`.glb` / `.gltf`):** Letakkan file model di `public/models/` (lihat panduan di `public/models/README.md`) dan isi properti `modelSrc` pada item terkait di `src/data/products.ts` atau `HERO_MEDIA.modelSrc`.
- **Fallback 3D Prosedural:** Apabila `modelSrc` belum diisi, `ModelViewer` otomatis merender model 3D prosedural dari `src/lib/proceduralFlowers.ts`, dan `HeroSection` merender cabang sakura 3D prosedural.

### Pembayaran Online (Midtrans)

Tombol **Order Now** pada produk berharga tetap (mis. `Rp150.000`) membuka halaman checkout `/checkout/:slug`. Pembeli mengisi nama, nomor WhatsApp, email, titik dan tanggal pick-up, serta catatan, lalu membayar lewat jendela Midtrans Snap. Metode yang muncul (QRIS, e-wallet, virtual account, kartu, dll.) mengikuti channel yang aktif di akun Midtrans. Setelah membayar, pembeli diarahkan ke `/order/status`, yang memeriksa status pembayaran langsung ke Midtrans. Produk berharga "Mulai dari …" atau "Price on request" tetap memakai alur pesan via Linktree karena harganya belum final.

Harga selalu dihitung di server dari `src/data/products.ts`, bukan dari browser. Server key Midtrans hanya dibaca oleh Netlify Functions di `netlify/functions/` dan tidak pernah dikirim ke browser.

1. Buat akun Midtrans, lalu ambil **Server Key** dan **Client Key** dari Dashboard → Settings → Access Keys. Mulailah dengan environment **Sandbox** (tanpa uang sungguhan).
2. **Lokal:** salin `.env.example` menjadi `.env.local`, isi key sandbox, lalu jalankan `npm run dev`. Endpoint pembayaran ikut berjalan di server development Vite.
3. **Netlify:** isi `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, dan `MIDTRANS_PRODUCTION` (`false` untuk sandbox, `true` untuk pembayaran nyata) di Site configuration → Environment variables, lalu deploy ulang. `netlify.toml` sudah mengatur perintah build, folder functions, dan fallback SPA. Functions hanya ikut ter-deploy lewat build Netlify yang terhubung ke Git atau lewat `netlify deploy`; mengunggah folder `dist` secara manual tidak menyertakannya.
4. Pesanan yang sudah dibayar tampil di Dashboard Midtrans → Transactions: titik dan tanggal pick-up ada di *custom field 1*, catatan pembeli di *custom field 2*.

---

## Features

- **Landing Page Editorial**
- **Katalog Produk**
- **3D Viewer Interaktif**
- **Pembayaran Online (Midtrans)**
- **Galeri & Tentang**
- **Aksesibilitas**
- **Efek Visual**
- **Performa**

---

## Contributing

Kontribusi sangat terbuka! Ikuti alur berikut:

1. **Fork** repositori ini, lalu clone hasil fork ke komputer kamu.
2. **Buat branch baru** dari `dev`:

   ```bash
   git checkout dev
   git checkout -b feat/nama-fitur
   ```

3. **Lakukan perubahan.** Patuhi pedoman di [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) dan [`docs/AGENTS.md`](docs/AGENTS.md), gunakan design token Tailwind yang sudah ada, dan perbarui [`docs/WORKLOG.md`](docs/WORKLOG.md) bila relevan.
4. **Pastikan build lolos** sebelum commit:

   ```bash
   npm run build
   ```

5. **Commit** menggunakan format [Conventional Commits](https://www.conventionalcommits.org/):

   ```text
   feat(viewer): tambah kontrol rotasi otomatis
   fix(catalogue): perbaiki filter kategori kosong
   refactor(home): migrasi HeroSection ke Tailwind
   docs: perbarui README
   ```

6. **Push** branch kamu dan buka **Pull Request** ke branch `dev` dengan deskripsi singkat perubahan dan screenshot bila mengubah tampilan.
