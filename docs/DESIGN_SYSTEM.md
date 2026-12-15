# Design System — PerennialHaven

## 1. Art Direction

**Arah visual:** Minimalist Botanical Editorial.

Kesan yang ingin dibangun:
- Elegan dan tenang.
- Natural, hangat, dan premium.
- Bersih dengan whitespace yang cukup.
- Fotografi bunga menjadi pusat perhatian.
- UI tidak boleh terasa seperti marketplace atau dashboard.

Jangan menggunakan gaya generik “AI landing page”, gradient neon, glow berlebihan, glassmorphism berlebihan, atau dekorasi yang mengalahkan objek bunga.

## 2. Brand Naming

- Nama brand wajib ditulis: `PerennialHaven`.
- Jangan mengubah menjadi `Perennial Haven`, `Perennial`, atau nama lain pada UI utama.
- Logo belum tersedia. Jangan membuat logo teks, monogram, ikon bunga, atau logo sementara.
- Area brand mark di navbar boleh dibiarkan kosong dengan spacing yang tetap rapi. Navigasi tetap harus mudah dipahami.

## 3. Color Tokens

Gunakan palet berikut: permukaan blush putih mengikuti logo, aksen forest dan brown mengikuti katalog PDF:

| Token | Hex | Penggunaan |
|---|---|---|
| `--color-ivory` | `#FAF7F5` | Background utama |
| `--color-forest` | `#294F3F` | Heading, link, aksen utama |
| `--color-sage` | `#E5DCD8` | Surface sekunder |
| `--color-brown` | `#604533` | Aksen hangat, teks sekunder |
| `--color-white` | `#FFFFFF` | Surface netral |
| `--color-ink` | `#252820` | Body text |

Pastikan kontras teks tetap terbaca. Warna di atas adalah titik awal; implementasikan sebagai CSS variables/design tokens agar mudah disesuaikan.

## 4. Typography

Rekomendasi:
- Display/heading: `Cormorant Garamond` atau `Playfair Display`.
- Body/UI: `Inter` atau `DM Sans`.

Aturan:
- Heading editorial dapat memakai serif dengan ukuran besar dan weight normal.
- Body text menggunakan sans-serif yang jelas.
- Jangan menggunakan terlalu banyak jenis font.
- Hero copy maksimal satu headline pendek dan satu kalimat pendukung opsional.
- Hindari paragraf panjang pada landing page.

## 5. Layout dan Spacing

- Gunakan whitespace yang lega.
- Konten section memiliki max-width konsisten.
- Desktop: grid katalog dapat 3 kolom, menyesuaikan lebar viewport.
- Tablet: 2 kolom.
- Mobile: 1 atau 2 kolom sesuai ruang dan keterbacaan.
- Jaga jarak antarseksi; jangan menumpuk terlalu banyak informasi.
- Gunakan border tipis atau divider halus bila dibutuhkan.
- Radius komponen cenderung kecil hingga sedang; hindari semua elemen berbentuk pill.

## 6. Hero — Aturan Wajib

Hero adalah satu area gambar yang memenuhi lebar viewport (full-bleed) dan idealnya tinggi minimal `85svh`, dapat mencapai `100svh`.

**Dilarang membuat hero dua kolom.**
**Dilarang membuat hero dengan gambar di satu sisi dan teks di kolom sisi lain.**

Ketentuan:
- Satu gambar menjadi background/visual utama seluruh hero.
- Gunakan `background-size: cover` atau image dengan `object-fit: cover`.
- Sediakan overlay halus hanya bila dibutuhkan agar teks terbaca.
- Teks sedikit: nama `PerennialHaven` dan satu tagline pendek.
- Copy ditempatkan di area gambar dengan posisi yang elegan, bukan di panel terpisah.
- Navbar boleh overlay/transparan di atas hero jika kontras dan usability terjaga.
- Foto hero belum diberikan. Buat slot/placeholder netral yang jelas secara struktur; jangan mengambil foto stock atau menghasilkan gambar bunga.
- Jangan memecah hero menjadi carousel otomatis.

Contoh copy (boleh digunakan):
- `A little beauty in every bloom.`
- `Flowers, thoughtfully arranged.`
Pilih satu saja. Jangan menambahkan banyak CTA atau paragraf.

## 7. Product Image Placeholder — Aturan Wajib

Untuk semua foto produk katalog:
- Jangan menggunakan stock image.
- Jangan menggunakan image generation.
- Jangan menggunakan foto dari pencarian web.
- Jangan menggunakan foto produk lain sebagai pengganti.
- Jangan mengisi gambar dengan gradient atau ilustrasi bunga.
- Buat area placeholder polos dengan rasio gambar konsisten.
- Placeholder tidak perlu teks “coming soon” kecuali diminta.
- Komponen harus mudah menerima `imageSrc` di masa depan.

Disarankan gunakan `aspect-ratio: 4 / 5` atau rasio lain yang konsisten dengan desain. Area kosong tetap memiliki background netral agar grid tidak rusak.

## 8. Product Card

Konten:
- Image placeholder.
- Nama produk.
- Kategori/ukuran (jika tersedia).
- Harga.
- Link `View Details` atau `Explore in 3D` jika relevan.

Jangan:
- Menambahkan diskon, rating, stok, badge bestseller, atau review yang tidak ada di sumber.
- Menampilkan tombol pembelian.
- Menampilkan harga yang tidak tersedia.

## 9. Motion

Gunakan motion yang halus dan fungsional:
- Hover transition ringan.
- Fade/slide pendek saat section masuk viewport jika tidak mengganggu.
- Transisi navigasi sederhana.
- Hindari parallax berat, animasi berulang, cursor custom yang mengganggu, dan animasi yang menurunkan performa.

## 10. 3D Viewer Visual

- Canvas harus memiliki ukuran yang jelas dan responsif.
- Background viewer dapat memakai ivory atau sage.
- Kontrol diletakkan di area yang mudah dijangkau.
- Gunakan ikon dengan label/tooltip bila perlu.
- Sediakan `Reset View`, `Zoom`, `Fullscreen`, dan interaksi rotate.
- Jangan menambahkan kontrol yang tidak didukung implementasi.
- Jangan membuat model placeholder berbentuk bunga.

## 11. Responsive Rules

- Mobile bukan sekadar desktop yang diperkecil.
- Navbar berubah menjadi menu mobile.
- Hero tetap satu gambar full-bleed.
- Teks hero tidak boleh menutupi focal point gambar.
- 3D viewer harus mendukung touch interaction jika library/controller mendukung.
- Kontrol viewer tidak boleh terlalu kecil untuk disentuh.
- Product card tidak boleh menyebabkan horizontal scroll.

## 12. Do / Don't

### Do
- Gunakan ruang kosong secara sengaja.
- Utamakan foto dan model 3D.
- Jaga konsistensi warna dan tipografi.
- Gunakan komponen yang reusable.
- Buat empty state yang rapi.

### Don't
- Jangan membuat logo sendiri.
- Jangan mengisi foto katalog dengan gambar sementara.
- Jangan membuat hero dua kolom.
- Jangan membuat UI seperti toko online dengan cart/checkout.
- Jangan menambah section hanya untuk memenuhi panjang halaman.
- Jangan menambahkan copy brand yang tidak didukung informasi.
