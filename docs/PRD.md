# Product Requirements Document (PRD)
## PerennialHaven — Interactive 3D Flower Catalogue

**Status:** Draft untuk implementasi  
**Produk:** Website katalog bunga  
**Brand:** PerennialHaven  
**Tujuan utama:** Menampilkan koleksi bunga dan memungkinkan pengunjung mengeksplorasi model buket dalam 3D.

---

## 1. Ringkasan Produk

PerennialHaven adalah website katalog digital untuk toko bunga. Website berfungsi sebagai media pengenalan brand dan presentasi koleksi produk. Pengunjung dapat menjelajahi kategori produk, membaca informasi dasar, melihat galeri, serta membuka model buket dalam 3D apabila modelnya tersedia.

Website ini **bukan e-commerce penuh**. Satu-satunya fitur transaksi adalah pembayaran online via Midtrans Snap untuk produk berharga tetap, dengan pengambilan (pick-up) di titik studio; fitur ini diminta secara eksplisit pada Desember 2026. Tidak ada keranjang, akun pengguna, pengiriman, atau manajemen stok.

Pengalaman visual harus terasa minimalis, elegan, tenang, dan berfokus pada fotografi bunga serta objek 3D.

## 2. Latar Belakang dan Masalah

Katalog saat ini berbentuk dokumen PDF. Website akan mengubah pengalaman katalog statis tersebut menjadi pengalaman digital yang lebih mudah dijelajahi. Keunggulan utama yang ingin ditonjolkan adalah eksplorasi buket melalui model 3D.

## 3. Tujuan

1. Memperkenalkan PerennialHaven melalui landing page yang kuat secara visual.
2. Menyajikan produk dalam kategori yang jelas.
3. Menampilkan informasi produk secara konsisten.
4. Menyediakan 3D viewer untuk model yang telah disediakan tim.
5. Menampilkan foto karya toko melalui gallery ketika aset tersedia.
6. Menjaga pengalaman penggunaan yang baik pada desktop maupun mobile.

## 4. Bukan Tujuan (Out of Scope)

Jangan implementasikan hal berikut kecuali diminta secara eksplisit:
- Shopping cart. (Checkout dan payment gateway Midtrans untuk produk berharga tetap sudah diminta dan diimplementasikan.)
- Login, register, user profile.
- Order form atau pemesanan online selain checkout Midtrans di atas.
- Dashboard admin/CMS. (Halaman `/studio` untuk menghapus ulasan dan membaca pesan Help & Contact sudah diminta dan diimplementasikan.)
- Database transaksi.
- Chatbot atau AI recommendation.
- Product customization interaktif yang mengubah komposisi model 3D.
- Wishlist dan stok. (Ulasan dan rating untuk studio sudah diminta dan diimplementasikan di `/reviews`.)
- Harga dinamis atau kalkulasi harga otomatis.

Selain checkout Midtrans, ulasan, dan formulir Help & Contact, website hanya untuk melihat katalog.

## 5. Target Pengguna

Pengunjung umum yang ingin:
- Mengenal PerennialHaven.
- Melihat jenis rangkaian bunga yang tersedia.
- Membandingkan nama, ukuran, deskripsi, dan harga indikatif.
- Mengamati buket dari beberapa sudut melalui 3D viewer.
- Melihat inspirasi rangkaian bunga dari gallery.

## 6. Prinsip Pengalaman

- **Visual first:** bunga dan model 3D adalah fokus utama.
- **Minimal copy:** gunakan teks seperlunya.
- **No fabricated assets:** jangan membuat atau mengambil foto produk sendiri.
- **Clear navigation:** pengunjung harus mudah berpindah antara landing page, katalog, detail produk, dan viewer.
- **Progressive enhancement:** katalog tetap dapat digunakan walaupun model 3D belum tersedia.
- **Responsive:** layout harus nyaman di desktop, tablet, dan mobile.

## 7. Struktur Halaman

### 7.1 Home / Landing Page
Urutan section:
1. Navbar minimal.
2. Hero full-bleed image.
3. Intro singkat brand.
4. Featured collections.
5. Highlight 3D experience.
6. Gallery preview.
7. About singkat.
8. Footer.

### 7.2 Collections / Catalogue
- Menampilkan produk dari kategori Bouquet, Single, dan Gift.
- Filter kategori: All, Bouquet, Single, Gift.
- Product card menampilkan nama, deskripsi ringkas, ukuran bila ada, dan harga.
- Foto produk untuk saat ini berupa area placeholder kosong.
- Jangan menampilkan tombol Add to Cart atau Buy Now.
- CTA yang diperbolehkan: `View Details` atau `Explore in 3D`.

### 7.3 Product Detail
- Nama produk.
- Kategori.
- Deskripsi.
- Ukuran jika tersedia.
- Harga seperti yang tercantum di katalog.
- Area foto/preview.
- CTA menuju 3D viewer jika model tersedia.
- Jika model belum tersedia, tampilkan status ketersediaan yang informatif atau sembunyikan CTA 3D; jangan tampilkan viewer rusak.

### 7.4 3D Viewer
- Menampilkan model GLB/GLTF yang disediakan tim.
- Mendukung rotate, zoom, pan, reset view, dan fullscreen jika memungkinkan.
- Menyediakan loading, error, dan empty state.
- Tidak boleh mengarang model pengganti.

### 7.5 Gallery
- Menampilkan karya/rangkaian bunga berdasarkan materi katalog atau foto tambahan yang kelak diberikan.
- Untuk tahap awal, gunakan placeholder kosong.
- Tidak perlu harga.

### 7.6 About
- Deskripsi singkat PerennialHaven.
- Jangan mengarang sejarah, alamat, jam buka, nomor telepon, atau klaim brand.
- Jika informasi belum diberikan, siapkan struktur konten yang mudah diisi atau sembunyikan bagian yang belum memiliki data.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Navbar dapat mengarahkan pengguna ke section/halaman yang sesuai | Must |
| FR-02 | Hero menampilkan satu gambar full-bleed, bukan dua kolom | Must |
| FR-03 | Katalog menampilkan kategori Bouquet, Single, Gift | Must |
| FR-04 | Pengguna dapat memfilter katalog berdasarkan kategori | Must |
| FR-05 | Product card menampilkan informasi produk yang tersedia | Must |
| FR-06 | Foto produk katalog tetap berupa placeholder kosong sampai aset diberikan | Must |
| FR-07 | Product detail menampilkan informasi yang tersedia | Must |
| FR-08 | 3D viewer dapat memuat model GLB/GLTF | Must |
| FR-09 | 3D viewer menyediakan kontrol dasar interaksi | Must |
| FR-10 | Viewer memiliki loading, error, dan empty state | Must |
| FR-11 | Gallery memiliki layout responsif | Should |
| FR-12 | Website responsif untuk mobile, tablet, dan desktop | Must |
| FR-13 | Tidak ada alur transaksi atau pemesanan | Must |

## 9. Kebutuhan Non-Fungsional

- Performa: hindari memuat seluruh model 3D sekaligus di landing page.
- Accessibility: semantic HTML, alt text saat gambar tersedia, focus state, dan kontras memadai.
- Responsiveness: tidak ada horizontal overflow pada ukuran layar umum.
- Maintainability: data produk dipisahkan dari komponen UI.
- Reliability: kegagalan memuat model 3D tidak boleh merusak halaman lainnya.
- Consistency: gunakan design tokens dari `DESIGN_SYSTEM.md`.

## 10. Kriteria Penerimaan

Proyek dapat dianggap memenuhi PRD apabila:
- Landing page memiliki hero satu gambar full-bleed dan teks minimal.
- Nama brand ditulis persis `PerennialHaven`.
- Tidak ada logo buatan atau logo sementara.
- Katalog memiliki tiga kategori utama.
- Data nama, deskripsi, ukuran, dan harga sesuai data sumber.
- Gambar katalog belum diisi dan tidak digantikan stock/AI images.
- Tidak ada fitur cart, checkout, atau order.
- 3D viewer dapat memuat aset GLB/GLTF yang valid saat aset tersedia.
- Kontrol 3D dasar bekerja.
- Tampilan responsif.
- Tidak ada broken image/model yang terlihat sebagai error teknis tanpa penanganan.

## 11. Asumsi dan Hal yang Belum Diputuskan

- Framework dan dependency harus mengikuti repository yang sudah ada. Jika repository kosong, minta konfirmasi atau gunakan stack yang telah disepakati tim.
- Foto hero belum disediakan.
- Logo belum tersedia.
- Foto katalog sengaja dikosongkan untuk tahap awal.
- Model 3D belum tersedia pada tahap dokumentasi ini.
- Informasi kontak dan cerita brand belum disediakan.
