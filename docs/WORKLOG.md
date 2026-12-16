# Worklog & Dokumentasi Implementasi PerennialHaven

n mainclear

Dokumen ini mencatat seluruh pekerjaan yang telah dilakukan untuk mengembangkan website katalog bunga **PerennialHaven**, lokasi file yang dibuat, materi/isi teknis pada setiap file, hasil verifikasi, serta daftar aset yang masih menunggu dari tim.

---

## 1. Ringkasan Eksekutif & Keputusan Stack

- **Nama Brand:** `PerennialHaven`
- **Arah Visual:** Minimalist Botanical Editorial
- **Design Read (Anti-Slop):** Editorial botanical catalogue & interactive 3D showcase untuk pengunjung toko bunga, dengan dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.
- **Stack yang Dipilih (Opsi A sesuai `docs/TECHNICAL_SPEC.md`):**
  - **UI Library:** React `19.1.0` + React DOM `19.1.0`
  - **Routing:** React Router DOM `7.6.0`
  - **Bahasa:** TypeScript `5.8.3` (`strict: true`, `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`)
  - **Bundler:** Vite `6.3.5` + `@vitejs/plugin-react`
  - **Styling:** CSS Design Tokens murni (`src/styles/tokens.css`, `src/styles/global.css`, serta stylesheet modular per komponen/halaman)
  - **3D Engine:** Three.js `0.187.0` + `@types/three` (di-lazy-load melalui `React.lazy` + dynamic `import()` hanya ketika model 3D tersedia)
  - **Package Manager Lokal:** `npm` (karena `bun` belum terpasang di lingkungan lokal)

---

## 2. Daftar Pekerjaan per Fase

| Fase                                | Lingkup Pekerjaan                                                                                                                                                                                                                                                                                                                                            | Status  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Phase 0: Repository Audit           | Audit branch git (`testing`, `dev-awal`, `main`), riwayat `package.json`/`tsconfig.json`, pengecekan runtime lokal (`node`, `npm`, `pnpm`, `bun`), dan pembacaan penuh seluruh dokumen `docs/`.                                                                                                                                          | Selesai |
| Phase 1: Foundation & Design System | Setup `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, sistem design tokens CSS, aksesibilitas dasar (skip link, focus-visible, pointer affordance, `prefers-reduced-motion`), komponen `MediaPlaceholder`, `Navbar` (logo kosong + mobile menu), `Footer`, dan `Layout`.                                                  | Selesai |
| Phase 2: Landing Page               | Implementasi `HomePage` dengan `HeroSection` full-bleed 1 komposisi (bukan 2 kolom), `IntroductionSection`, `FeaturedCollections`, `ThreeDHighlight`, `GalleryPreview`, dan `AboutPreview`.                                                                                                                                                    | Selesai |
| Phase 3: Catalogue & Product Detail | Pembuatan data terpusat `src/data/products.ts` (10 produk resmi dalam 3 kategori), `CategoryFilter` tersinkronisasi dengan URL query, `ProductCard`, `ProductGrid`, `CollectionsPage`, dan `ProductDetailPage`.                                                                                                                                  | Selesai |
| Phase 4: Three.js 3D Viewer         | Integrasi `ModelViewer` (scene, camera, studio lighting, `GLTFLoader`, `OrbitControls`, auto-framing via `Box3`, `ResizeObserver`, dispose cleanup penuh), `ViewerControls` (`Zoom In`, `Zoom Out`, `Reset View`, `Fullscreen`), `ViewerFallback` (empty/error state), `ViewerPage`, dan panduan folder `public/models/README.md`. | Selesai |
| Phase 5: Gallery & About            | Pembuatan data `src/data/gallery.ts` (10 kategori galeri awal), `GalleryPage` (placeholder polos tanpa harga), `AboutPage` (informasi resmi tanpa data karangan), `NotFoundPage`, serta routing `App.tsx`.                                                                                                                                         | Selesai |
| Phase 6: QA, Build & Polish         | Verifikasi kontras WCAG AA, scan zero em dash (`—`), `tsc --noEmit && vite build`, serta uji klik interaktif & responsif lintas desktop (1440px), tablet (768px), dan mobile (390px) beserta perbaikan scroll reset navigasi SPA.                                                                                                                       | Selesai |

---

## 3. Peta File & Materi Implementasi

### 3.1 Konfigurasi Proyek & Entry Point

| File               | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`   | Mendefinisikan dependency (`react`, `react-dom`, `react-router-dom`, `three`), devDependencies (`typescript`, `vite`, `@vitejs/plugin-react`, `@types/*`), serta script `dev`, `typecheck`, `build`, dan `preview`.       |
| `tsconfig.json`  | Konfigurasi TypeScript mode ketat (`strict`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `jsx: react-jsx`).                                                                                 |
| `vite.config.ts` | Konfigurasi bundler Vite dengan plugin React serta pemisahan chunk `manualChunks: { three: ['three'] }` agar library 3D terisolasi dari bundle utama halaman katalog.                                                                           |
| `index.html`     | Dokumen HTML5 dengan `<html lang="en">`, meta description, judul `PerennialHaven`, dan pemuatan non-blocking Google Fonts (`Cormorant Garamond` dan `DM Sans`).                                                                           |
| `src/main.tsx`   | Entry point aplikasi React yang memuat `src/styles/global.css` dan me-render `<App />` ke `#root`.                                                                                                                                          |
| `src/App.tsx`    | Router utama (`BrowserRouter`) untuk rute `/`, `/collections`, `/collections/:slug`, `/3d`, `/3d/:slug`, `/gallery`, `/about`, dan fallback `*` (`NotFoundPage`). Memakai `React.lazy` + `Suspense` untuk `ViewerPage`. |

### 3.2 Design System & Global Styling

| File                      | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/tokens.css` | CSS Custom Properties resmi dari `docs/DESIGN_SYSTEM.md`: 6 warna inti (`--color-ivory: #FFFEED`, `--color-forest: #294F3F`, `--color-sage: #D4DFC9`, `--color-brown: #604533`, `--color-white: #FFFFFF`, `--color-ink: #252820`), skala tipografi fluid (`clamp()`), skala spacing, container max-width, border radius arsitektural (`2px`/`4px`), dan transisi cepat (`180ms ease`).                                      |
| `src/styles/global.css` | Reset box-sizing, aturan `overflow-x: clip`, base layer `cursor: pointer` untuk seluruh kontrol aktif dan `cursor: not-allowed` untuk kontrol nonaktif, indikator `:focus-visible` kontras tinggi, `.skip-link`, `.sr-only`, sistem tombol (`.btn--primary`, `.btn--outline`, `.btn--ghost`) dengan tinggi tap target minimal `44px`, `.text-link`, `.page-header`, dan blok `@media (prefers-reduced-motion: reduce)`. |

### 3.3 Sumber Data Terpusat (Terpisah dari UI)

| File                     | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/data/products.ts` | Tipe TypeScript `ProductCategory` (`'bouquet' \| 'single' \| 'gift'`) dan `Product`, konfigurasi `HERO_MEDIA` (`imageSrc: undefined` siap diisi foto hero), metadata 3 kategori (`CATEGORY_LIST`), 10 produk resmi sesuai `docs/CONTENT_AND_CATALOG.md` (Bouquet: Whisper, Bloom, Blossom, Custom Size; Single: Petite dengan frasa asli `"vocal flower"`, Single; Gift: Bag O’ Joy, Bloombox, Flower Hampers, Cup & Flower), serta helper `getProductBySlug`, `getProductsByCategory`, dan `getProductsWithModels`. Tidak ada `imageSrc` atau `modelSrc` palsu. |
| `src/data/gallery.ts`  | Tipe `GalleryItem` dan daftar 10 kategori galeri awal dari katalog PDF (`Flower Basket`, `Bouquet`, `Korean Style`, `Table Flower Arrangement`, `Small Bouquet`, `Large Custom Bouquet`, `Hampers Flower Basket`, `Bridal Bouquet`, `Cup & Flower`, `Flower Lei`), seluruhnya tanpa harga dan dengan slot foto kosong.                                                                                                                                                                                                                                              |

### 3.4 Komponen Layout & Media Reusable

| File                                                      | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/common/MediaPlaceholder.tsx` & `.css` | Komponen frame media netral dengan rasio aspek tetap (default `4 / 5`). Menampilkan permukaan sage polos tanpa ilustrasi bunga, emoji, gradien tiruan, atau teks "coming soon" ketika `imageSrc` kosong; otomatis merender `<img>` (`object-fit: cover`, `loading`/`fetchPriority`, dan fallback `onError`) saat foto resmi diberikan.                                                                      |
| `src/components/layout/Navbar.tsx` & `.css`           | Navigasi fixed yang menjaga area logo kiri tetap kosong (`data-logo-slot="empty"`), 5 menu aktif (`Home`, `Collections`, `3D Experience`, `Gallery`, `About`), mode overlay transparan di atas hero dan solid ivory saat discroll/halaman dalam, serta tombol mobile berlabel `Menu`/`Close` (bukan ikon hamburger polos) yang mendukung penutupan via tombol `Escape` dan pengembalian fokus keyboard. |
| `src/components/layout/Footer.tsx` & `.css`           | Footer editorial 2 zona minimal berisi nama teks polos `PerennialHaven`, deskripsi ringkas katalog, dan 5 tautan navigasi aktif tanpa alamat/kontak karangan.                                                                                                                                                                                                                                                           |
| `src/components/layout/Layout.tsx`                      | Kerangka halaman (`Skip link` -> `Navbar` -> `<main id="main-content">` -> `Footer`) dengan sinkronisasi scroll-to-top instan (`useLayoutEffect`) saat perpindahan rute SPA.                                                                                                                                                                                                                                    |

### 3.5 Landing Page (`/`)

| File                                                       | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/home/HeroSection.tsx` & `.css`         | Hero **satu komposisi full-bleed** (`min-height: 88svh` mobile, `92svh` desktop), **bukan dua kolom**. Siap menerima gambar penuh (`<img>` dengan `fetchPriority="high"` dan scrim terbaca saat foto tersedia) dan menampilkan kanvas sage netral saat foto belum disediakan, dengan teks minimal: `PerennialHaven`, tagline `A little beauty in every bloom.`, dan 1 CTA `Explore Collection`. |
| `src/components/home/IntroductionSection.tsx` & `.css` | Pengenalan singkat 2 kalimat dengan komposisi editorial asimetris tanpa klaim atau sejarah brand yang tidak ada di sumber.                                                                                                                                                                                                                                                                                                |
| `src/components/home/FeaturedCollections.tsx` & `.css` | Presentasi 3 kategori utama (`Bouquet`, `Single`, `Gift`) beserta jumlah item aktual dari data katalog, ringkasan resmi, frame placeholder `4 / 5`, dan tautan langsung ke filter kategori masing-masing.                                                                                                                                                                                                         |
| `src/components/home/ThreeDHighlight.tsx` & `.css`     | Band penuh berwarna sage (`--color-sage`) yang menjelaskan fitur eksplorasi 3D, menampilkan status ketersediaan model secara jujur, dan CTA `Explore in 3D`.                                                                                                                                                                                                                                                          |
| `src/components/home/GalleryPreview.tsx` & `.css`      | Pratinjau 4 kategori galeri (`Bouquet`, `Korean Style`, `Bridal Bouquet`, `Flower Basket`) dalam frame placeholder polos tanpa harga + tautan `View Full Gallery`.                                                                                                                                                                                                                                              |
| `src/components/home/AboutPreview.tsx` & `.css`        | Ringkasan singkat tentang katalog PerennialHaven + tautan `Read About` ke `/about`.                                                                                                                                                                                                                                                                                                                                   |
| `src/pages/HomePage.tsx`                                 | Merangkai keenam section landing page sesuai urutan `docs/PRD.md` dan mengatur `document.title`.                                                                                                                                                                                                                                                                                                                      |

### 3.6 Catalogue & Product Detail (`/collections`, `/collections/:slug`)

| File                                                       | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/catalogue/CategoryFilter.tsx` & `.css` | Filter kategori (`All`, `Bouquet`, `Single`, `Gift`) dengan atribut `aria-pressed`, hitungan jumlah produk aktual, dan target sentuh minimal `44px`.                                                                                                                          |
| `src/components/catalogue/ProductCard.tsx` & `.css`    | Kartu produk reusable: placeholder `4 / 5`, kategori & ukuran (jika tersedia), nama produk, deskripsi katalog asli, harga Rupiah (`tabular-nums`), link `View Details`, dan link `Explore in 3D` (hanya muncul bila `modelSrc` sudah diisi). Bebas tombol transaksi/e-commerce. |
| `src/components/catalogue/ProductGrid.tsx` & `.css`    | Grid responsif 3 tahap (1 kolom mobile, 2 kolom tablet, 3 kolom desktop) dengan empty state informatif jika hasil filter kosong.                                                                                                                                                          |
| `src/pages/CollectionsPage.tsx` & `.css`               | Halaman katalog lengkap yang menyinkronkan kategori aktif dengan URL query `?category=bouquet\|single\|gift`, menampilkan status jumlah item (`aria-live="polite"`), serta catatan harga indikatif untuk produk custom/gift.                                                            |
| `src/pages/ProductDetailPage.tsx` & `.css`             | Halaman detail produk dengan breadcrumb navigasi, preview media `4 / 5`, informasi produk lengkap, spesifikasi terstruktur (`<dl>`), status ketersediaan model 3D yang rapi, rekomendasi produk lain di kategori yang sama, serta penanganan slug tidak ditemukan.                    |

### 3.7 Integrasi Three.js 3D Viewer (`/3d`, `/3d/:slug`)

| File                                                    | Materi / Isi & Tanggung Jawab                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/viewer/ModelViewer.tsx` & `.css`    | Komponen viewer Three.js yang hanya mengimpor `three`, `OrbitControls`, dan `GLTFLoader` secara dinamis ketika `modelSrc` valid tersedia. Meliputi: setup `Scene`, `PerspectiveCamera`, `WebGLRenderer` (`ACESFilmicToneMapping`, `SRGBColorSpace`, DPR max 2), 3-point studio lighting lembut, normalisasi skala & auto-framing via `Box3` + `Sphere`, `OrbitControls` dengan damping & dukungan touch, `ResizeObserver`, indikator progress loading, penanganan error + retry, serta pembersihan resource penuh (`cancelAnimationFrame`, `ResizeObserver.disconnect`, `controls.dispose`, traverse dispose geometry/material/texture, `renderer.dispose`) saat unmount. Tidak membuat model bunga palsu. |
| `src/components/viewer/ViewerControls.tsx` & `.css` | Toolbar kontrol aksesibel (`Zoom In`, `Zoom Out`, `Reset View`, dan `Fullscreen` jika didukung browser) yang otomatis nonaktif saat viewer berada pada empty/loading/error state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/components/viewer/ViewerFallback.tsx` & `.css` | State visual bersih untuk kondisi `empty` (menunggu file GLB/GLTF resmi) dan `error` (gagal memuat file/WebGL + tombol `Try Again` dan `Back to Collections`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/pages/ViewerPage.tsx` & `.css`                 | Halaman 3D Experience yang memadukan `ModelViewer`, ringkasan informasi produk terkait, panduan kontrol mouse/touch, dan daftar switcher otomatis jika lebih dari satu produk memiliki model 3D.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `public/models/README.md`                             | Panduan singkat bagi anggota tim pembuat aset 3D mengenai penempatan file `.glb`/`.gltf` dan cara menghubungkannya di `src/data/products.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### 3.8 Gallery, About & Error Route

| File                                      | Materi / Isi & Tanggung Jawab                                                                                                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/GalleryPage.tsx` & `.css`  | Halaman galeri responsif (1/2/3 kolom) menampilkan 10 kategori galeri dari katalog menggunakan placeholder polos kosong tanpa harga.                                                    |
| `src/pages/AboutPage.tsx` & `.css`    | Halaman tentang PerennialHaven yang hanya menyajikan informasi resmi mengenai tujuan katalog dan daftar 3 koleksi, tanpa mengarang alamat, jam buka, nomor telepon, atau sejarah brand. |
| `src/pages/NotFoundPage.tsx` & `.css` | Halaman fallback untuk URL tidak dikenal dengan navigasi kembali ke Home dan Collections.                                                                                               |

---

## 4. Ringkasan Kepatuhan Anti-Slop & Aksesibilitas

- **Verifikasi Kontras Warna WCAG AA (`contrast-check.py`):**
  - `#252820` pada `#FFFEED` = `14.72:1` (PASS)
  - `#294F3F` pada `#FFFEED` = `9.04:1` (PASS)
  - `#604533` pada `#FFFEED` = `8.62:1` (PASS)
  - `#252820` pada `#D4DFC9` = `10.83:1` (PASS)
  - `#294F3F` pada `#D4DFC9` = `6.65:1` (PASS)
  - `#604533` pada `#D4DFC9` = `6.34:1` (PASS)
  - `#FFFEED` pada `#294F3F` = `9.04:1` (PASS)
- **Zero Em Dash (`—`):** Seluruh file di `src/` dan `index.html` telah dipindai dan bebas dari karakter em dash.
- **Zero AI Slop:** Tidak ada gradien generik biru/ungu, tidak ada eyebrow pill di atas H1, tidak ada badge dekoratif, tidak ada emoji di UI, tidak ada panah dekoratif pada semua tombol, tidak ada footer 4 kolom template, dan tidak ada data/klaim karangan.

---

## 5. Hasil Verifikasi Build & QA Browser

1. **Typecheck & Production Build (`npm run build`):**
   - `tsc --noEmit` lulus tanpa error.
   - `vite build` lulus dalam `2.86s` dengan code-splitting terpisah antara bundle utama (`index-*.js`), `ViewerPage-*.js`, `OrbitControls-*.js`, `GLTFLoader-*.js`, dan `three-*.js`.
2. **Pengujian Browser (`http://localhost:5173/`):**
   - **Console errors & failed network requests:** `0` di semua rute dan viewport.
   - **Desktop (`1440×900`):** Hero full-bleed terverifikasi, logo navbar kosong, seluruh filter (`All: 10`, `Bouquet: 4`, `Single: 2`, `Gift: 4`) bekerja, `0` kontrol e-commerce, halaman detail `Whisper` menampilkan `±35 × 35 cm` dan `Rp150.000`, halaman `/3d` & `/3d/whisper` menampilkan empty state rapi dengan kontrol disabled, `/gallery` menampilkan 10 frame polos tanpa harga, `/about` menampilkan informasi faktual, dan `/does-not-exist` menampilkan halaman 404 dengan tombol `Return Home`.
   - **Tablet (`768×1024`) & Mobile (`390×844`):** `0` horizontal overflow di seluruh rute uji; tombol `Menu` mobile membuka daftar 5 tautan dan menutup kembali dengan tombol `Escape` sambil mengembalikan fokus keyboard ke tombol trigger.
   - **Perbaikan QA:** Memperbarui `Layout.tsx` memakai `useLayoutEffect` + `window.scrollTo({ top: 0, left: 0, behavior: 'instant' })` agar navigasi dari daftar produk yang sudah di-scroll selalu kembali ke posisi atas halaman detail.

---

## 6. Aset & Informasi yang Masih Menunggu dari Tim

1. **Logo Resmi PerennialHaven:** Setelah tersedia, tempatkan di `public/` dan sisipkan ke slot `.navbar__logo-slot` di `src/components/layout/Navbar.tsx`.
2. **Foto Hero Utama:** Tempatkan di `public/images/` dan isi properti `HERO_MEDIA.imageSrc` di `src/data/products.ts`.
3. **Foto Produk Katalog:** Isi properti `imageSrc` dan `imageAlt` per produk di `src/data/products.ts`.
4. **Foto Gallery:** Isi properti `imageSrc` dan `imageAlt` di `src/data/gallery.ts`.
5. **Model 3D Buket (`.glb`/`.gltf`):** Letakkan file di `public/models/` dan isi properti `modelSrc` (contoh: `'/models/whisper.glb'`) pada produk terkait di `src/data/products.ts`, lalu uji ulang kontrol rotate/zoom/pan/reset/fullscreen dengan model asli tersebut.
6. **Informasi Kontak & Profil Resmi Brand (opsional):** Dapat ditambahkan pada `src/pages/AboutPage.tsx` dan `src/components/layout/Footer.tsx` setelah materi resmi disepakati.

---

## 7. Pembaruan Tambahan (Hero 3D Sakura, Kelopak Jatuh, & Foto Resmi PDF)

Berdasarkan arahan lanjutan pengguna, ditambahkan pembaruan berikut:

### 7.1 Ekstraksi & Integrasi Foto Resmi dari `docs/Perennial-Haven-Product-Catalogue.pdf`

- **20 file foto resmi (`.webp`)** diekstrak langsung dari `Perennial-Haven-Product-Catalogue.pdf` dengan pemotongan alpha transparan (*tight crop*) untuk buket cutout dan kompresi optimal:
  - **10 Foto Produk (`public/images/products/`):** `whisper.webp`, `bloom.webp`, `blossom.webp`, `custom-size.webp`, `petite.webp`, `single.webp`, `bag-o-joy.webp`, `bloombox.webp`, `flower-hampers.webp`, `cup-and-flower.webp`.
  - **10 Foto Gallery (`public/images/gallery/`):** `flower-basket.webp`, `bouquet.webp`, `korean-style.webp`, `table-flower-arrangement.webp`, `small-bouquet.webp`, `large-custom-bouquet.webp`, `hampers-flower-basket.webp`, `bridal-bouquet.webp`, `cup-and-flower.webp`, `flower-lei.webp`.
- **File yang diperbarui:**
  - `src/components/common/MediaPlaceholder.tsx` & `.css`: mendukung `imageFit="contain"` (untuk buket cutout transparan dengan padding rapi & bayangan lembut) dan `imageFit="cover"` (untuk foto persegi penuh).
  - `src/data/products.ts` & `src/data/gallery.ts`: memetakan seluruh 20 foto resmi beserta `imageAlt` dan `imageFit`.
  - `src/components/home/FeaturedCollections.tsx`, `src/components/home/GalleryPreview.tsx`, `src/components/catalogue/ProductCard.tsx`, `src/pages/ProductDetailPage.tsx`, dan `src/pages/GalleryPage.tsx`: menampilkan fotografi asli katalog tanpa memaksakan 3D pada produk katalog.

### 7.2 Bunga Sakura 3D Organik di Hero Section (Full-Bleed, Bukan 2 Kolom)

- **File baru:** `src/components/home/HeroFlowerCanvas.tsx` (di-lazy-load di `src/components/home/HeroSection.tsx`).
- **Materi teknis:**
  - Geometri kelopak sakura 3D parametrik (`createSakuraPetalGeometry`) dengan cekungan alami, lengkungan memanjang, serta lekukan V khas ujung sakura.
  - Tekstur prosedural resolusi tinggi (`512×512`) untuk gradasi blush pangkal ke ujung putih-merah muda + bump map urat kelopak (`MeshPhysicalMaterial` dengan `sheen` lembut dan `RoomEnvironment` IBL).
  - Komposisi cabang kayu sakura melengkung (`createTaperedBranchGeometry` berbasis `CatmullRomCurve3`), 6 bunga mekar & setengah mekar lengkap dengan 18–28 benang sari melengkung, kepala sari emas, putik, kelopak hijau/perunggu, 4 kuncup bunga, dan 5 daun botani bergerigi.
  - Gerakan angin organik multi-harmonik per cabang, per bunga, per kelopak, dan per daun + respon pointer/drag halus.
  - **Optimasi performa & aksesibilitas:** `IntersectionObserver` menghentikan render loop otomatis saat Hero ter-scroll keluar layar, berhenti saat tab tidak aktif, mematuhi `prefers-reduced-motion: reduce`, melakukan disposal WebGL penuh saat unmount, serta siap menukar model ke file `.glb` melalui `HERO_MEDIA.modelSrc`.

### 7.3 Efek Kelopak Sakura Jatuh dengan Kontrol Jeda (`Pause Petals`)

- **File baru:** `src/components/common/PetalOverlay.tsx` & `.css` (terpasang global melalui `src/components/layout/Layout.tsx`).
- **Materi teknis:**
  - Menggunakan 1 buah `<canvas>` 2D ringan (`position: fixed; inset: 0; pointer-events: none; aria-hidden="true"`) sehingga klik, scroll, dan seleksi teks tidak pernah terhalang.
  - Opasitas kelopak secara lembut diredupkan di kolom tengah bacaan desktop agar teks selalu mudah dibaca; jumlah kelopak dibatasi (`12` di mobile, `20` di desktop).
  - Dilengkapi tombol kontrol `Pause Petals` / `Play Petals` (`aria-pressed`, ukuran sentuh minimal `44px`) di pojok kanan bawah serta padding bawah ekstra pada `Footer.css` agar tidak pernah menutupi tautan footer.
  - Default berhenti bila pengguna mengaktifkan `prefers-reduced-motion: reduce`, dan otomatis jeda saat `document.hidden`.

---

## 8. Pembaruan Opsi 1 (Model 3D Prosedural 10 Produk) & Transisi Ringan

### 8.1 Model 3D Prosedural Three.js untuk Seluruh 10 Produk Katalog

- **File baru:** `src/lib/proceduralFlowers.ts` (di-lazy-load secara dinamis di dalam `ModelViewer.tsx`, tidak membebani bundle halaman utama).
- **Materi teknis:**
  - Pustaka primitif botani sculpted (`createOrganicPetalGeo`, `createRose`, `createGerbera`, `createPeonyCarnation`, `createTulip`, `createMiniDaisy`, `createLeafSprig`, `createRibbonBow`, `createBouquetWrapper`) dengan material `MeshPhysicalMaterial` (`sheen` lembut) dan `RoomEnvironment` IBL.
  - 10 model 3D utuh 360° yang disesuaikan dengan foto masing-masing di `Perennial-Haven-Product-Catalogue.pdf`:
    1. `whisper`: wrapping maroon, pita satin, anyelir putih, gerbera pink, mawar pink, dan tulip blush.
    2. `bloom`: wrapping hijau sage + kertas aksen krem, gerbera oranye, mawar butter-cream & putih, serta pom-pom hijau.
    3. `blossom`: wrapping putih-blush berlapis, peony merah marun besar, mawar pastel pink, gerbera putih, dan filler tinggi.
    4. `custom-size`: wrapping krem bertekstur besar, mawar magenta, gerbera pink & krem, anyelir pink, dan pita organza blush.
    5. `petite`: wrapping putih dengan tisu blush, 1 mawar peach utama, 2 filler koral, dan bunga chamomile kecil.
    6. `single`: 1 mawar pink bertangkai panjang dengan daun di dalam kerucut selofan transparan (`transmission`) dan pita pink.
    7. `bag-o-joy`: tas hadiah persegi putih bertali dan pita, berisi tulip blush/krem, gerbera putih/biru muda, mawar pastel, dan aksen bunny-tail.
    8. `bloombox`: kotak silinder hijau zaitun berpita krem dengan peony peach besar, mawar koral & blush, gerbera oranye/kuning, tulip, dan spire bunga krem.
    9. `flower-hampers`: wadah merah berband goni dengan botol kaca hijau-foil emas, mawar merah, gerbera merah berpita, beri merah mengilap, dan daun pinus.
    10. `cup-and-flower`: carrier kraft berisi 2 cup pink (1 bertutup, 1 berisi bunga krisan putih, gerbera kuning-putih, anyelir pink, pita pink, dan aksen cokelat).
- **Integrasi UI:**
  - `src/components/viewer/ModelViewer.tsx`: mendukung `modelSrc` (prioritas `.glb`/`.gltf` jika diisi) sekaligus fallback otomatis ke `proceduralSlug` (360° `OrbitControls`, `autoRotate` lembut yang berhenti saat user berinteraksi, `Zoom In`, `Zoom Out`, `Reset View`, `Fullscreen`, serta disposal WebGL lengkap).
  - `src/pages/ViewerPage.tsx` & `.css`: langsung menampilkan produk pertama di `/3d` + tombol switcher 10 produk (`Browse All 3D Arrangements`).
  - `src/components/catalogue/ProductCard.tsx`, `src/pages/ProductDetailPage.tsx`, dan `src/components/home/ThreeDHighlight.tsx`: menghubungkan tombol `Explore in 3D` untuk seluruh 10 produk.

### 8.2 Transisi Ringan Antar-Section & Antar-Halaman

- **File baru:** `src/components/common/RevealSection.tsx` & `RevealSection.css`.
  - Menggunakan `IntersectionObserver` (`threshold: 0.08`, memicu sekali saja) dengan transisi halus `opacity 0 -> 1` dan `translateY(16px) -> 0` selama `520ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - Diterapkan pada section di `HomePage.tsx`, `CollectionsPage.tsx`, `ProductDetailPage.tsx`, `GalleryPage.tsx`, dan `AboutPage.tsx`.
- **Transisi Rute:** Keyed wrapper `.page-transition` pada `src/components/layout/Layout.tsx` + `@keyframes page-enter` (`280ms`) di `src/styles/global.css`.
- **Aksesibilitas:** Kedua transisi otomatis dinonaktifkan ketika pengguna mengaktifkan `prefers-reduced-motion: reduce`.

### 8.3 Favicon Bunga pada Tab Browser

- **File baru:** `public/favicon.svg` — ikon bunga sakura 5 kelopak (`#F8D2DD` / `#D56C8B` / `#F2C85B`) di atas lingkaran hijau hutan PerennialHaven (`#294F3F`) agar jelas terbaca pada tab browser mode terang maupun gelap.
- **File diperbarui:** `index.html` — menambahkan `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` menggantikan ikon petir bawaan Vite.

## 9. Migrasi Styling ke Tailwind CSS v4

- **Dependensi baru:** `tailwindcss` dan `@tailwindcss/vite` (plugin di `vite.config.ts`).
- **Token desain:** isi `src/styles/tokens.css` pindah ke blok `@theme` di `src/index.css`. Palet, skala teks, dan radius bawaan Tailwind dikosongkan, jadi utilitas yang tersedia hanya token brand (`bg-forest`, `text-h1`, `px-gutter`, `max-w-page`, `rounded-sm`, `shadow-subtle`, `ease-editorial`).
- **Aturan dasar:** aturan elemen dari `global.css` (body, heading, link, focus-visible, cursor, reduced motion) pindah ke `@layer base` di `src/index.css`, di atas preflight Tailwind.
- **Primitif bersama:** `.btn*`, `.container*`, `.text-link`, `.page-header*` menjadi class set di `src/styles/ui.ts` (`button.primary|outline|ghost`, `container`, `containerNarrow`, `textLink`, `pageHeader`).
- **Komponen:** ke-23 file `.css` komponen dan halaman dihapus. Semua style sekarang berupa utilitas di `className`.
- **Verifikasi:** harness Playwright membandingkan screenshot full-page dan sekitar 100 computed property per elemen (termasuk hover) pada 7 rute × 4 lebar layar, plus menu mobile dan navbar saat di-scroll, terhadap baseline sebelum migrasi. Hasil akhir 0 piksel berbeda dan 0 style berbeda. Perbedaan yang tidak terlihat secara konstruksi dikecualikan secara eksplisit, misalnya border-style pada border 0px, layer shadow transparan, dan `start` ≡ `flex-start`.
- **Perubahan perilaku yang disengaja:** di Tailwind v4, `hover:` hanya aktif pada perangkat dengan `@media (hover: hover)`, sehingga efek hover tidak lagi "menempel" setelah tap di layar sentuh.
