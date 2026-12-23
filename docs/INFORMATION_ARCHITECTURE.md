# Information Architecture — PerennialHaven

## 1. Sitemap

```text
PerennialHaven
├── Home (/)
│   ├── Hero
│   ├── Brand Introduction
│   ├── Featured Collections
│   ├── 3D Experience Highlight
│   ├── Gallery Preview
│   ├── Reviews Preview (3 ulasan terbaru, hanya jika ada ulasan)
│   ├── About Preview
│   └── Footer
│
├── Collections (/collections)
│   ├── All
│   ├── Bouquet
│   ├── Single
│   └── Gift
│
├── Product Detail (/collections/:slug)
│   ├── Product Information
│   ├── Image Placeholder
│   └── 3D Viewer Entry (jika model tersedia)
│
├── 3D Experience (/3d/:slug)
│   ├── 3D Canvas
│   ├── Viewer Controls
│   └── Product Information
│
├── Gallery (/gallery)
│
├── Reviews (/reviews)
│   ├── Ringkasan rating
│   ├── Daftar ulasan
│   └── Formulir ulasan
│
├── About (/about)
│
├── Help & Contact (/contact)
│   ├── Pertanyaan umum
│   └── Formulir pesan
│
└── Studio Admin (/studio, tidak ada di navbar)
```

Rute dapat disesuaikan dengan struktur repository. Jika project menggunakan single-page sections, tidak wajib membuat seluruh rute terpisah. Prioritaskan pengalaman yang sederhana.

## 2. Navbar

Item navigasi:
- Home
- Collections
- 3D Experience
- Gallery
- Reviews
- About
- Contact

Brand/logo area:
- Nama brand tetap `PerennialHaven` sebagai data/identitas.
- Karena logo belum tersedia, jangan membuat visual logo pengganti.
- Jika nama brand ditampilkan sebagai teks navigasi, gunakan plain text tanpa ikon logo.

## 3. Alur Pengguna Utama

```text
Home
  |
  v
Explore Collections
  |
  v
Choose Category
  |
  v
Select Product
  |
  v
Product Detail
  |
  +---- Model available? ---- Yes ----> 3D Viewer
  |                                  |
  |                                  v
  |                         Rotate / Zoom / Reset
  |
  +---- No ----> Show product details without broken viewer
```

## 4. Hierarki Konten Home

1. Hero full-bleed image.
   - Nama: PerennialHaven.
   - Tagline singkat.
   - Satu CTA opsional menuju katalog.
2. Introduction.
   - Maksimal 1–2 kalimat.
   - Hindari klaim brand yang belum diberikan.
3. Featured Collections.
   - Tiga kategori utama.
4. 3D Experience Highlight.
   - Jelaskan secara singkat bahwa beberapa buket dapat dieksplorasi dalam 3D.
5. Gallery Preview.
   - Gunakan placeholder kosong sampai foto tersedia.
6. About.
   - Konten hanya jika informasi resmi sudah diberikan.
7. Footer.

## 5. Interaksi dan Label

Gunakan label yang konsisten:
- `Explore Collection`
- `View Details`
- `Explore in 3D`
- `Reset View`
- `Fullscreen`
- `Gallery`
- `About`

Hindari label:
- `Buy Now`
- `Add to Cart`
- `Checkout`
- `Order Now`
