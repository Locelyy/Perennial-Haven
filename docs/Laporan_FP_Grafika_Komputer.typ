// ===================== DATA (isi di sini) =====================
#let judul    = "PerennialHaven — Katalog Bunga Interaktif dengan Viewer 3D"
#let kelas    = "F"
#let kelompok = "Marin Kitagawa"
#let anggota  = (
  ("Mahendra Agung", "5025241032"),
  ("Hamzah Ali Abdillah", "5025241023"),
  ("Acquirell Kriswanto", "5025241035"),
  ("Bara Semangat Rohmani", "5025241144"),
)
#let dosen = "Wijayanti Nurul Khotimah, S.Kom., M.Sc., Ph.D."
#let repo  = "https://github.com/Locelyy/Perennial-Haven"

// ===================== GAYA =====================
#let biru  = rgb("#1F4E79")
#let biru2 = rgb("#2E75B6")
#let abu   = rgb("#7F7F7F")
#let muda  = rgb("#EAF2FA")

#set document(title: "Laporan Final Project Grafika Komputer")
#set page(paper: "a4", margin: 2cm)
#set text(font: ("Arial", "Liberation Sans"), size: 11pt, lang: "id")
#set par(leading: 0.6em, spacing: 0.9em)
#set heading(numbering: none)
#show heading.where(level: 1): it => block(above: 15pt, below: 8pt, sticky: true,
  text(15pt, weight: "bold", fill: biru, it.body))
#show heading.where(level: 2): it => block(above: 12pt, below: 6pt, sticky: true,
  text(12pt, weight: "bold", fill: biru2, it.body))

#let catatan(isi) = text(10pt, style: "italic", fill: abu, isi)

// Tabel standar: baris pertama jadi header biru dan berulang tiap halaman
#let tabel(kolom, header, ..isi) = {
  set text(9pt)
  set par(leading: 0.5em)
  table(
    columns: kolom,
    stroke: 0.5pt + rgb("#BFBFBF"),
    inset: (x: 5pt, y: 5pt),
    fill: (_, y) => if y == 0 { biru },
    table.header(..header.map(h => text(fill: white, weight: "bold", h))),
    ..isi,
  )
}

// Checkbox sumber: 0 = buat sendiri, 1 = download, 2 = AI, 3 = AI & edit
#let sumber(pilih: none) = {
  ([Buat sendiri], [Download], [Generate AI], [Generate AI & Edit])
    .enumerate()
    .map(((i, s)) => [#if pilih == i [☑] else [☐] #s])
    .join(linebreak())
}

// Komponen diagram
#let simpul(isi) = block(
  width: 100%, inset: 6pt, radius: 4pt,
  fill: muda, stroke: 0.8pt + biru2,
  align(center, text(8.5pt, isi)),
)
#let panah(label: none) = align(center, text(8pt, fill: biru)[
  #if label != none [#label \ ]
  #text(13pt)[↓]
])
#let kanan = align(center + horizon, text(13pt, fill: biru)[→])

// ===================== MODE DRAF =====================
#let draf = true      // true = draf ON, false = draf OFF (final)
#let sudah-ada = (     // gambar yang tetap ditampilkan saat draf ON
  // "lampiran/objek-01-whisper.png",
)

#let gambar(file, ..opsi) = {
  if not draf or file in sudah-ada {
    image(file, ..opsi)
  } else {
    rect(
      width: opsi.named().at("width", default: 100%),
      height: opsi.named().at("height", default: 4cm),
      stroke: (paint: red, dash: "dashed"),
      align(center + horizon, text(8pt, fill: red)[Gambar belum dimuat \ #file]),
    )
  }
}

#let lampiran(huruf, file, keterangan) = figure(
  gambar("lampiran/" + file, width: 80%),
  caption: keterangan,
  kind: image,
  supplement: [Gambar],
  numbering: n => huruf + "." + str(n),
)

#set page(background: if draf {
  rotate(-45deg, text(90pt, fill: rgb(255, 0, 0, 30))[DRAF])
})

// ===================== SAMPUL =====================
#align(center)[
  #v(2.5cm)
  #text(20pt, weight: "bold", fill: biru)[LAPORAN FINAL PROJECT \ GRAFIKA KOMPUTER]
  #v(1cm)
  #text(16pt, weight: "bold", judul)

  Kelas #kelas -- Kelompok #kelompok
  #v(1.5cm)
  *Anggota Kelompok:*

  #for (i, a) in anggota.enumerate() [#(i + 1). #a.at(0) -- #a.at(1) \ ]
  #v(1cm)
  Dosen Pengampu: #dosen
  #v(1fr)
  #text(12pt, weight: "bold")[
    DEPARTEMEN TEKNIK INFORMATIKA \
    FAKULTAS TEKNOLOGI ELEKTRO DAN INFORMATIKA CERDAS \
    INSTITUT TEKNOLOGI SEPULUH NOPEMBER \
    SURABAYA 2026
  ]
]

#pagebreak()
#set page(footer: context align(center, text(9pt, counter(page).display())))

= 1. Identitas Proyek
#tabel((3000fr, 6638fr), ([Item], [Isian]),
  [Judul proyek], [#judul],
  [Kelas / Kelompok], [#kelas / #kelompok],
  [Deskripsi singkat], [Website katalog digital PerennialHaven untuk pengunjung yang ingin mengenal dan menjelajahi koleksi rangkaian bunga. Aplikasi menyediakan halaman katalog, detail produk, galeri, dan viewer 3D interaktif berbasis browser; produk dengan harga tetap juga dapat dibayar melalui Midtrans dan diambil di titik pick-up yang tersedia.],
  [Bahasa / library / engine], [TypeScript, React 19, Vite 6, Three.js 0.187, React Router 7, dan Tailwind CSS 4.],
  [Platform target], [Web browser; antarmuka responsif untuk desktop dan perangkat mobile.],
  [Tautan repositori GitHub], [#link(repo)],
  [Tautan video presentasi], [Belum tercantum],
  [Tautan demo online (bila ada)], [Belum tercantum],
)

= 2. Repositori GitHub
Seluruh kode sumber wajib disimpan di repositori GitHub. Akun GitHub dosen (email: #link("mailto:wijay.cs@gmail.com")) harus sudah ditambahkan ke repositori sebelum laporan dikumpulkan.

#tabel((3000fr, 6638fr), ([Item], [Isian]),
  [Tautan repositori], [#link(repo)],
  [Visibilitas], [Public],
  [Akun dosen yang ditambahkan], [Perlu dikonfirmasi.],
  [Peran akun dosen], [Perlu dikonfirmasi.],
  [Status undangan], [Perlu diverifikasi.],
  [Tanggal ditambahkan], [Perlu dikonfirmasi.],
)

== Ketentuan repositori
- Terdapat README.md berisi deskripsi, cara instalasi, cara menjalankan, dan kontrol interaksi.
- Riwayat commit menunjukkan kontribusi setiap anggota (gunakan akun GitHub masing-masing).
- Aset berukuran besar boleh disimpan di Git LFS atau Google Drive dengan tautan di README.

#pagebreak(weak: true)
= 3. Daftar Objek
Daftar objek yang muncul di program beserta asal-usulnya.

#catatan[Nama PJ di Bagian 3 dan 4 menunjukkan kontributor yang tercatat pada riwayat commit, bukan penetapan pembagian kerja resmi.]

#tabel((550fr, 1300fr, 1750fr, 1800fr, 2288fr, 1050fr, 900fr),
  ([No], [Nama Objek], [Deskripsi / Fungsi], [Sumber], [Detail Sumber], [Lisensi], [PJ]),
  [1], [Whisper], [Model 3D buket untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/whisper.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Hamzah, Acquirell.],
  [2], [Bloom], [Model 3D buket untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/bloom.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Acquirell.],
  [3], [Blossom], [Model 3D buket untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/blossom.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Hamzah.],
  [4], [Custom Size], [Model 3D buket untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/custom-size.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Hamzah.],
  [5], [Petite], [Model 3D rangkaian bunga untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/petite.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Hamzah, Acquirell.],
  [6], [Single], [Model 3D mawar untuk viewer interaktif.], sumber(pilih: 1), [File `public/models/single.glb`; file sumber dan pembuat model belum tercatat.], [Perlu dikonfirmasi.], [Acquirell.],
  [7], [Manekin], [Model manusia dengan tinggi yang dapat disesuaikan untuk pratinjau skala buket.], sumber(pilih: 1), [“PLANAR HUMAN BASE RIGS” oleh dacancino, Sketchfab: #link("https://sketchfab.com/3d-models/planar-human-base-rigs-15a1d670d29b4195a10c23dca0d13da9")[tautan model].], [CC BY 4.0; atribusi di `public/models/mannequin-LICENSE.txt`.], [Acquirell.],
  [8], [Bunga 3D pada hero], [Bunga sakura 3D prosedural pada halaman utama.], sumber(pilih: 3), [Kode Three.js di `src/components/home/HeroFlowerCanvas.tsx`; tekstur dibuat melalui Canvas API.], [Aset prosedural dalam kode proyek.], [Mahendra, Hamzah, Acquirell.],
  [9], [Kelopak sakura], [Efek kelopak bergerak di atas halaman.], sumber(pilih: 0), [Digambar secara prosedural dengan Canvas 2D di `src/components/common/PetalOverlay.tsx`.], [Aset prosedural dalam kode proyek.], [Mahendra, Hamzah.],
  [10], [Foto produk dan galeri], [Media pada kartu produk, halaman detail, dan galeri.], sumber(pilih: 1), [File di `public/images/products/` dan `public/images/gallery/`; foto galeri diekstrak dari PDF katalog proyek.], [Perlu dikonfirmasi.], [Mahendra, Acquirell.],
  [11], [Logo dan favicon], [Identitas visual pada navigasi dan tab browser.], sumber(pilih: 2), [File `public/logo.png`, `public/favicon.png`, dan `public/favicon.svg`; asal pembuat belum tercatat.], [Perlu dikonfirmasi.], [Acquirell.],
)

== Rekapitulasi sumber objek
#tabel((4000fr, 2800fr, 2838fr), ([Sumber], [Jumlah objek], [Persentase (%)]),
  [Buat sendiri], [1], [9,1],
  [Download], [8], [72,7],
  [Generate AI], [1], [9,1],
  [Generate AI & Edit], [1], [9,1],
  [*Total*], [*11*], [*100*],
)

#pagebreak(weak: true)
= 4. Daftar Menu dan Fitur
Daftar menu, tombol, dan fitur interaksi di dalam program.

#tabel((550fr, 1550fr, 2850fr, 2050fr, 1500fr, 1138fr),
  ([No], [Nama Menu / Fitur], [Fungsi], [Cara Akses / Kontrol], [Konsep Grafika], [PJ]),
  [1], [Navigasi utama], [Berpindah antara Home, Collections, 3D Experience, Gallery, dan About.], [Pilih tautan navigasi; pada layar kecil buka menu hamburger.], [Antarmuka responsif dan transisi halaman.], [Mahendra, Hamzah, Acquirell.],
  [2], [Hero 3D], [Menampilkan bunga sakura 3D dan CTA menuju katalog.], [Halaman Home; klik Explore Collection.], [Geometri 3D, tekstur prosedural, pencahayaan, kamera perspektif.], [Mahendra, Hamzah, Acquirell.],
  [3], [Filter kategori], [Menyaring produk menurut Bouquet, Single, atau Gift.], [Klik All / Bouquet / Single / Gift pada Collections.], [Tata letak dan umpan balik status.], [Mahendra, Hamzah.],
  [4], [Detail produk], [Menampilkan deskripsi, harga, foto, dan akses viewer bila model tersedia.], [Pilih kartu produk pada Collections.], [Komposisi media dan teks; tampilan foto/3D.], [Mahendra, Hamzah, Acquirell.],
  [5], [Viewer 3D], [Mengamati model rangkaian bunga dari berbagai sudut.], [Buka 3D Experience atau Explore in 3D; drag untuk rotasi, scroll/pinch untuk zoom, drag kanan/dua jari untuk pan.], [Scene Three.js, proyeksi perspektif, OrbitControls, material, pencahayaan.], [Mahendra, Hamzah, Acquirell.],
  [6], [Kontrol viewer], [Memperbesar, memperkecil, mengembalikan framing awal, dan fullscreen bila didukung.], [Klik Zoom In, Zoom Out, Reset View, atau Fullscreen.], [Transformasi kamera dan rendering WebGL.], [Mahendra, Hamzah, Acquirell.],
  [7], [Pratinjau ukuran buket], [Membandingkan tinggi buket dengan model manusia.], [Klik Show in Hands; geser Person height (140--200 cm).], [Transformasi model 3D dan perbandingan skala.], [Acquirell.],
  [8], [Gallery dan About], [Menjelajahi foto rangkaian dan informasi brand.], [Pilih Gallery atau About pada navigasi.], [Grid media responsif dan komposisi halaman.], [Mahendra, Hamzah, Acquirell.],
  [9], [Checkout dan status pesanan], [Membayar produk berharga tetap melalui Midtrans dan melihat status pembayaran.], [Klik Order Now, isi detail pesanan, pilih Pay, lalu cek halaman status.], [Formulir dan tampilan status transaksi.], [Acquirell.],
  [10], [Efek kelopak dan intro], [Transisi pembuka dan dekorasi kelopak sakura yang berhenti otomatis.], [Muncul saat halaman dibuka; menghormati preferensi reduced motion.], [Animasi Canvas 2D dan transisi CSS.], [Mahendra, Hamzah.],
)

#pagebreak(weak: true)
== Alur navigasi menu

#block(breakable: false, width: 100%)[
  *A. Navigasi utama*
  #simpul[*Header / Footer*]
  #panah()
  #grid(columns: (1fr,) * 5, gutter: 6pt,
    simpul[*Home* \ `/`],
    simpul[*Collections* \ `/collections`],
    simpul[*3D Experience* \ `/3d`],
    simpul[*Gallery* \ `/gallery`],
    simpul[*About* \ `/about`],
  )
]

#v(10pt)

#block(breakable: false, width: 100%)[
  *B. Alur pemesanan*
  #simpul[*Detail Produk* (`/collections/:slug`) atau *3D Experience* (`/3d/:slug`)]
  #panah()
  #simpul[*Order Now:* periksa jenis harga]
  #grid(columns: (1fr, 1fr), gutter: 12pt,
    [
      #panah(label: [Harga tetap])
      #simpul[*Checkout* \ `/checkout/:slug`]
    ],
    [
      #panah(label: [Harga mulai / belum ditentukan])
      #simpul[*Linktree* (tab baru) \ Pesan order disalin]
    ],
  )
]

#v(10pt)

#block(breakable: false, width: 100%)[
  *C. Alur pembayaran*
  #grid(columns: (1fr, 14pt, 1fr, 14pt, 1fr, 14pt, 1fr), align: horizon,
    simpul[*Checkout* \ Klik Pay],
    kanan,
    simpul[*Server* \ Membuat transaksi],
    kanan,
    simpul[*Midtrans Snap* \ Pilih metode],
    kanan,
    simpul[*Status Pesanan* \ `/order/status`],
  )
  #panah(label: [Berdasarkan state])
  #grid(columns: (1fr,) * 5, gutter: 6pt,
    simpul[*Pending*],
    simpul[*Paid*],
    simpul[*Failed*],
    simpul[*Refunded*],
    simpul[*Error / Not found*],
  )
]

#v(10pt)

*D. Transisi lainnya*
#tabel((2600fr, 4200fr, 2838fr), ([Dari], [Aksi / Kondisi], [Ke]),
  [Home], [Explore Collection atau kartu kategori], [Collections],
  [Home], [Preview Gallery / Preview About], [Gallery / About],
  [Collections], [Filter kategori (query berubah)], [Collections],
  [Collections], [View Details], [Detail Produk],
  [Collections], [Explore in 3D, jika model tersedia], [3D Experience],
  [Detail Produk], [Breadcrumb / Back to Collections], [Collections],
  [3D Experience], [Show in Hands], [Halaman yang sama],
  [Checkout], [Validasi atau layanan gagal], [Checkout (pesan error)],
  [Midtrans Snap], [Jendela ditutup sebelum selesai], [Checkout],
  [Pending], [Cek otomatis tiap 5 detik (maks. 5 menit) atau Check again], [Status Pesanan],
  [Failed], [Order again, jika ringkasan order tersedia], [Checkout],
  [Semua status], [Back to Collections], [Collections],
  [Semua status], [Contact us], [Linktree],
  [Rute tidak dikenal], [Halaman Not Found: Return Home / Back to Collections], [Home / Collections],
)

#pagebreak(weak: true)
= 5. Pembagian Tugas
Rincian tugas setiap anggota, merujuk ke nomor objek (Bagian 3) dan nomor menu (Bagian 4).

#tabel((550fr, 1700fr, 1400fr, 1900fr, 2988fr, 1100fr),
  ([No], [Nama], [NRP], [Akun GitHub], [Rincian Tugas], [Kontribusi (%)]),
  [1], [Mahendra Agung], [5025241032], [#link("https://github.com/HenMahen")[HenMahen]], [Implementasi awal katalog web/3D, struktur aplikasi, media, dan dokumentasi (commit c4466f7). \ Objek 8--10; Menu 1--6, 8, 10.], [Belum diisi],
  [2], [Hamzah Ali Abdillah], [5025241023], [#link("https://github.com/AbdillahHamzahAli")[AbdillahHamzahAli]], [UI dan navigasi, katalog/detail produk, viewer 3D, optimasi model, efek intro/kelopak, README (commit 2e9a16e, 8911759, ccd60af, d92df36). \ Objek 1, 3--5, 8, 9; Menu 1--6, 8, 10.], [Belum diisi],
  [3], [Acquirell Kriswanto], [5025241035], [#link("https://github.com/Locelyy")[Locelyy]], [Preview ukuran/manekin, katalog dan aset, About/brand, Order Now, checkout Midtrans, tes E2E (commit 10fab2c, 8599f99, 8b7fa30). \ Objek 1, 2, 5--8, 10, 11; Menu 1, 2, 4--9.], [Belum diisi],
  [4], [Bara Semangat Rohmani], [5025241144], [#link("https://github.com/betasygma")[betasygma]], [Penyusunan laporan FP dan dokumentasi proyek.], [Belum diisi],
  [], [*Total*], [], [], [], [*Belum diisi*],
)

== Pernyataan kelompok
Kami menyatakan bahwa pembagian tugas di atas sesuai dengan kontribusi nyata setiap anggota, dan seluruh objek yang bukan buatan sendiri telah dicantumkan sumbernya.

#let ttd = (
  "ttd-01.png",
  "ttd-02.png",
  "ttd-03.jpg",
  "ttd-04.png",
)
#let n = ttd.len()

#block(breakable: false, table(
  columns: (1fr,) * n,
  ..range(1, n + 1).map(i => align(center)[Anggota #i]),
  ..ttd.map(f => align(center)[
    #gambar(f, height: 2cm)
  ]),
))

#pagebreak(weak: true)
= Lampiran A. Tangkapan Layar Objek

#lampiran("A", "objek-01-whisper.png", [Objek 1. Whisper])
#lampiran("A", "objek-02-bloom.png", [Objek 2. Bloom])
#lampiran("A", "objek-03-blossom.png", [Objek 3. Blossom])
#lampiran("A", "objek-04-custom-size.png", [Objek 4. Custom Size])
#lampiran("A", "objek-05-petite.png", [Objek 5. Petite])
#lampiran("A", "objek-06-single.png", [Objek 6. Single])
#lampiran("A", "objek-07-manekin.png", [Objek 7. Manekin])
#lampiran("A", "objek-08-bunga-hero.png", [Objek 8. Bunga 3D pada hero])
#lampiran("A", "objek-09-kelopak-sakura.png", [Objek 9. Kelopak sakura])
#lampiran("A", "objek-10-foto-produk-galeri.png", [Objek 10. Foto produk dan galeri])
#lampiran("A", "objek-11-logo-favicon.png", [Objek 11. Logo dan favicon])

#pagebreak(weak: true)
= Lampiran B. Tangkapan Layar Menu
#counter(figure.where(kind: image)).update(0)

#lampiran("B", "menu-01-home.png", [Menu 1. Home])
#lampiran("B", "menu-02-collections.png", [Menu 2. Collections])
#lampiran("B", "menu-03-filter-kategori.png", [Menu 3. Filter kategori])
#lampiran("B", "menu-04-detail-produk.png", [Menu 4. Detail produk])
#lampiran("B", "menu-05-viewer-3d.png", [Menu 5. Viewer 3D])
#lampiran("B", "menu-06-kontrol-viewer.png", [Menu 6. Kontrol viewer])
#lampiran("B", "menu-07-pratinjau-ukuran.png", [Menu 7. Pratinjau ukuran])
#lampiran("B", "menu-08-gallery-about.png", [Menu 8. Gallery dan About])
#lampiran("B", "menu-09-checkout-status.png", [Menu 9. Checkout dan status pesanan])
#lampiran("B", "menu-10-efek-intro.png", [Menu 10. Efek kelopak dan intro])