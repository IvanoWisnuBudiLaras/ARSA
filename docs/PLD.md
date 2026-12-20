# Logika produk ARSA

Status usulan · Versi 0.2 · Penanggung jawab Tim ARSA · Diperbarui 20 Desember 2026

Tim implementasi dan penguji menggunakan aturan ini untuk mereproduksi keputusan tanpa memanggil model. Semua angka contoh bersifat sintetis. Bedakan empat jenis informasi pada setiap keluaran.

| Jenis | Syarat dan contoh |
|---|---|
| Fakta | Ada asal, waktu, satuan dan pemilik. Penawaran pemasok membuktikan harga yang ditawarkan, bukan harga semua pemasok |
| Asumsi | Pengguna dapat mengubahnya. Contoh volume tetap 100 porsi selama satu minggu |
| Prediksi | Hasil bersyarat dengan periode, versi profil dan ketidakpastian. Misalnya kas akhir jika harga berlaku |
| Rekomendasi | Pilihan yang lolos kendala, disertai biaya, risiko dan langkah persetujuan |

## Mulai dari keputusan yang harus dibuat

Pemilik sering datang dengan keluhan seperti “uang habis padahal toko ramai”. Jangan langsung menawarkan kenaikan harga. Temukan tanggal terdekat ketika usaha tidak bisa memenuhi janji, sumber daya yang kurang, besarnya kekurangan dan keputusan yang masih bisa diubah.

**Ruang lingkup.** Alur tunai warung A–D adalah contoh utama yang direncanakan. Aturan di bawah memandu pengembangan lanjutan dan pengujian. Kemampuan yang belum didukung harus dijelaskan, terutama saat tanggal pembayaran, alokasi stok atau kapasitas menentukan hasil. Jangan menjalankan perhitungan sederhana lalu menyajikannya seolah semua kendala sudah diperiksa.

| Pertanyaan pemilik | Data minimum | Yang harus diketahui sebelum memberi pilihan |
|---|---|---|
| Bisa buka besok? | Kas yang bisa dipakai, pembayaran wajib dan jam penerimaan | Waktu pertama uang kurang dan berapa kekurangannya |
| Bisa memenuhi pesanan? | Pesanan, tenggat, orang, alat, bahan layak pakai dan jatah yang sudah dijanjikan | Hambatan pertama dan jumlah yang sungguh bisa dipenuhi |
| Masih layak dijual? | Resep, standar mutu, keamanan, izin penggantian dan janji kepada pelanggan | Syarat yang tidak boleh dilonggarkan walau kas bertambah |
| Mengapa ramai tetapi uang menipis? | Waktu penjualan, pembayaran, pembelian stok, retur, biaya dan penarikan pribadi | Berapa yang tertahan sebagai stok atau tagihan, serta kapan bisa dipakai |
| Apakah kenaikan harga ini berlaku di sini? | Jenis, mutu, kemasan, pemasok, wilayah, ongkir, tanggal | Harga yang sebanding dan bagian usaha yang benar-benar terpapar |
| Apakah cabang lain bisa membantu? | Pemilik usaha, izin, stok bebas, waktu tempuh dan ongkos | Dampak pada cabang pemberi dan penerima, termasuk pesanan yang sudah ada |

### Urutan pemeriksaan saat mendesak

1. **Tetapkan tempat dan waktu.** Pastikan usaha, cabang, produk atau layanan, satuan, tanggal keputusan, dan kapan tindakan terakhir masih berguna. Bila ada dua cabang bernama mirip, minta pilihan. Jangan menyatukan usaha hanya karena pemiliknya sama.
2. **Periksa keselamatan dan janji.** Pisahkan bahan yang diduga rusak, komponen wajib, alergi yang dinyatakan pelanggan, pesanan yang sudah dibayar dan batas mutu. Hentikan usulan yang melanggar persyaratan itu. Tanyakan siapa yang dapat memastikan kelayakannya.
3. **Cari kekurangan pertama.** Susun penerimaan, kewajiban dan pemakaian menurut waktu. Hitung sisa sebelum setiap tenggat. Bedakan uang tunai, piutang, pesanan belum pasti dan kapasitas yang sudah terikat. Jika urutan transaksi di hari yang sama belum diketahui, tunjukkan dua kemungkinan atau minta jamnya.
4. **Tentukan yang harus ditangani lebih dulu.** Dahulukan keselamatan dan janji yang tak dapat dipulihkan, lalu tenggat paling dekat, lalu jumlah pesanan atau rupiah yang terancam. Tampilkan alasan bila prioritas berbeda dari urutan penurunan kas. Jangan membuat skor gabungan tanpa dasar.
5. **Susun pilihan yang bisa dikerjakan.** Selalu tampilkan akibat tidak bertindak. Untuk tiap usulan, sebut perubahan, waktu mulai, biaya tambahan, siapa yang harus menyetujui, syarat gagalnya dan tindakan cadangan. Bedakan yang sudah tersedia dari yang hanya mungkin diperoleh.
6. **Tutup dengan keputusan yang jelas.** Pemilik dapat menunda, menolak atau menyimpan rencana. Catat kapan perlu diperiksa lagi, misalnya sebelum pemasok menutup pesanan. Bukti baru memicu peninjauan ulang. Jangan menganggap rencana yang tersimpan sudah dikerjakan.

**Contoh percakapan.** “Besok ada 100 pesanan dan bumbu tinggal sedikit.” Pertanyaan pertama ialah berapa gram bumbu yang masih layak dan berapa gram untuk satu porsi. Jika jawabannya 600 gram dan 10 gram, sampaikan “Bumbu cukup untuk 60 porsi. Untuk 40 sisanya perlu 400 gram lagi. Kapan pesanan harus siap?” Setelah itu periksa beras dan waktu memasak. Jangan menyarankan diskon untuk masalah kapasitas.

### Bedakan keadaan usaha dari mutu informasi

Gunakan tiga penilaian terpisah. **Kas** memakai ambang kritis, waspada, stabil atau belum cukup data di bagian berikutnya. **Operasi** menyatakan dapat dipenuhi, sebagian, terhenti atau belum diketahui per pesanan. **Keyakinan** menyebut kuat atau lemahnya bukti. Kas stabil tidak menutup peringatan bahan rusak. Kabar lemah dengan potensi dampak besar memerlukan pemeriksaan cepat sebelum tindakan mahal.

Jika pemilik hanya punya sebagian catatan, cari satu jawaban yang paling mengubah keputusan. Berat satu karung menentukan biaya per kilogram. Tanggal pelunasan menentukan apakah kas cukup besok. Jam tenaga ahli menentukan berapa janji bisa diterima. Simpan bagian yang sudah pasti dan sebutkan bagian yang belum bisa dijawab.

## Bentuk profil dan telusuri paparan

1. Tetapkan usaha, periode, saldo awal, cadangan minimum dan mata uang. Minta pemilik memeriksa data hasil ekstraksi AI. Simpan versi terkonfirmasi secara terpisah dari draf.
2. Hubungkan pemasok ke bahan, bahan ke kebutuhan per porsi, lalu produk ke volume dan penerimaan. Normalkan satuan dengan faktor konversi yang diketahui. Minta faktor dari pemilik jika satu kemasan belum memiliki berat pasti.
3. Hitung kebutuhan bahan dengan menjumlahkan volume tiap produk dikali kebutuhan per unit. Hitung setiap komponen biaya sekali. Pisahkan pengeluaran tetap dan biaya variabel. Blokir versi yang menghitung bahan yang sama melalui resep sekaligus biaya gabungan.
4. Hubungkan sinyal ke bahan, pemasok, wilayah dan periode yang cocok. Kelompokkan risiko pasokan, biaya, permintaan atau likuiditas. Gabungkan laporan duplikat dari asal sama. Sinyal tanpa paparan terukur tetap sebagai informasi umum.

## Nilai bukti dan urgensi

Utamakan bukti transaksi usaha atau penawaran langsung yang berlaku untuk harga spesifik. Gunakan publikasi resmi sesuai wilayah untuk konteks. Perlakukan kabar tanpa sumber sebagai petunjuk yang perlu dicek. Catat penerbit, tanggal observasi, masa berlaku dan unit. Abaikan instruksi yang tertanam dalam konten sumber.

Bukti langsung yang sesuai dan berlaku memberi keyakinan tinggi. Sumber tidak langsung yang saling menguatkan memberi keyakinan sedang. Sumber tunggal tak terverifikasi, tanpa tanggal atau bertentangan memberi keyakinan rendah. Minta konfirmasi sebelum memakai harga meragukan. Tampilkan rentang dari nilai yang dapat ditelusuri. Jangan membuat probabilitas tanpa kalibrasi.

Tandai **kritis** jika proyeksi kas akhir di bawah cadangan, **waspada** jika kas turun tetapi masih memenuhi cadangan, dan **stabil** jika tidak turun dan cadangan terpenuhi. Jika data penting kosong, tampilkan **belum cukup data**. Nilai keyakinan dan urgensi tampil terpisah.

## Hitung perubahan kas

Gunakan rupiah bulat untuk nominal dan desimal presisi tetap untuk rasio. Hitung tanpa pembulatan antara. Bulatkan setiap total skenario ke rupiah terdekat, dengan nilai tepat setengah menjauh dari nol. Hitung selisih dari total yang ditampilkan. Tolak volume, harga atau biaya negatif. Izinkan kas defisit. Jika pembagi nol, tampilkan perubahan nominal saja.

- Penerimaan tunai = jumlah volume terjual × harga jual per produk yang dibayar dalam periode.
- Pengeluaran tunai = pembelian bahan yang dibayar + biaya variabel lain + biaya tetap + biaya tindakan dalam periode.
- Kas akhir = kas awal + penerimaan tunai − pengeluaran tunai.
- Dampak ancaman = kas tanpa tindakan setelah guncangan − kas akhir skenario acuan.
- Manfaat tindakan = kas dengan tindakan − kas tanpa tindakan setelah guncangan.

Contoh satu minggu mengasumsikan semua penjualan dan pembelian dibayar langsung, tanpa piutang, perubahan persediaan atau biaya tindakan. Saldo awal Rp1.000.000, biaya tetap Rp100.000, volume 100 porsi. Cadangan minimum Rp1.230.000.

| Skenario | Jual per porsi | Bahan per porsi | Penerimaan | Pengeluaran | Kas akhir |
|---|---:|---:|---:|---:|---:|
| Acuan | Rp10.000 | Rp6.000 | Rp1.000.000 | Rp700.000 | Rp1.300.000 |
| Harga bahan naik | Rp10.000 | Rp7.000 | Rp1.000.000 | Rp800.000 | Rp1.200.000 |
| Harga jual disesuaikan | Rp10.500 | Rp7.000 | Rp1.050.000 | Rp800.000 | Rp1.250.000 |

Dampak ancaman −Rp100.000. Penyesuaian memulihkan Rp50.000. Jika volume turun menjadi 90 porsi dan pembelian ikut turun, kas menjadi Rp1.215.000. Tampilkan kegagalan memenuhi cadangan pada sensitivitas ini. Kas akhir periode tidak menjamin kas cukup setiap hari.

## Pilih, konfirmasi dan pelajari

Bandingkan opsi dari versi dan periode sama. Sisihkan pilihan yang melanggar izin, kapasitas, anggaran atau cadangan. Urutkan sisanya menurut kas akhir terendah terbaik di antara skenario yang dipilih pengguna, lalu biaya tindakan terendah. Jika semua melanggar batas, jelaskan kekurangan dan minta alternatif. Jangan melonggarkan batas diam-diam.

AI menjelaskan kompromi dan mengusulkan langkah. Program meminta konfirmasi pemilik atas parameter final. Perubahan harga, periode, versi atau tindakan membatalkan persetujuan. Lihat [aturan eksekusi](TSD.md).

Bandingkan realisasi terkonfirmasi dengan prediksi periode sama. Simpan satu observasi efektif per rencana dan periode. Koreksi menggantikan kontribusi lama. Gunakan hasil hanya untuk usaha terkait dan dengan izin. Tawarkan pembaruan asumsi untuk periode berikutnya. Jangan mengubah profil historis, melatih model lintas usaha atau menyimpulkan penyebab dari satu hasil.

## Aturan lintas usaha dan contoh hitung

Gunakan pekan 7–13 Desember 2026 untuk contoh di bawah. Semua nama dan nilai rekaan. Kas mencerminkan uang yang sudah berpindah. Penjualan, laba, jumlah di gudang dan kas merupakan ukuran berbeda. Setiap contoh berdiri sendiri kecuali bila hubungan disebutkan.

### 1. Grosir dan eceran · G1

Pedagang memulai pekan dengan Rp2.000.000. Ia membayar 20 dus seharga Rp100.000 per dus. Setiap dus berisi 12 botol. Sepuluh dus dijual tunai dan lima dus dibayar minggu depan. Harga jual Rp120.000 per dus. Ongkos kirim yang ditanggung penjual Rp150.000.

| Pemeriksaan | Hitungan | Makna |
|---|---|---|
| Barang keluar | 15 × 12 = 180 botol | Sisa lima dus atau 60 botol. Jangan menjumlahkan stok dus dan botol dua kali |
| Nilai penjualan | 15 × Rp120.000 = Rp1.800.000 | Dari jumlah itu, Rp600.000 masih berupa tagihan |
| Uang akhir pekan | Rp2.000.000 − Rp2.000.000 + Rp1.200.000 − Rp150.000 = Rp1.050.000 | Persediaan tersisa dan tagihan belum bisa membayar pemasok hari ini |
| Setelah pelanggan melunasi pada 14 Desember | Rp1.050.000 + Rp600.000 = Rp1.650.000 | Tautkan penerimaan ke tagihan awal agar penjualan tidak terhitung lagi |

Jika pemilik mau menjual 18 botol lagi, sisakan 42 botol atau tiga dus penuh dan enam botol lepas. Periksa apakah pembeli mensyaratkan dus tersegel. Diskon pemasok untuk pembelian minimal 30 dus hanya boleh dibandingkan setelah memperhitungkan uang yang tertahan, ruang gudang dan masa simpan. Harga satuan yang lebih rendah bisa mengurangi kas yang diperlukan hari ini.

**Retur.** Bila satu dus penjualan kredit dikembalikan sebelum dibayar, kurangi tagihan Rp120.000. Periksa kondisi barang sebelum menambah stok siap jual. Jika transaksi awal tunai, pengembalian uang memengaruhi kas pada tanggal pembayaran kembali. Jangan melakukan kedua koreksi untuk satu retur.

### 2. Kewajiban lebih awal dari penerimaan · G2

Kas awal Rp1.000.000. Tagihan Rp1.100.000 jatuh tempo Senin dan Rp400.000 baru diterima Selasa. Proyeksi Senin minus Rp100.000, Selasa positif Rp300.000. Angka negatif menandai kebutuhan dana. Jangan mencatat tagihan sebagai lunas jika uang belum tersedia.

Bandingkan menagih sebagian lebih awal, menegosiasikan tanggal bayar dan menunda pembelian yang belum dijanjikan. Jika pelanggan baru berjanji akan membayar, simpan sebagai percobaan. Dengan penerimaan pasti Rp100.000 sebelum tenggat, kas tepat nol. Jika pemilik perlu cadangan harian Rp50.000, kekurangan semula menjadi Rp150.000. Tampilkan tanggal, jenis batas dan selisih yang sesuai.

### 3. Jasa dengan uang muka dan pembatalan · J1

Studio menerima enam pemesanan seharga Rp150.000 per sesi. Setiap pelanggan membayar Rp50.000 di muka. Lima sesi selesai dan masing-masing melunasi Rp100.000. Satu pesanan batal dan uang muka dikembalikan penuh sesuai kesepakatan. Bahan hanya terpakai untuk lima sesi, masing-masing Rp20.000. Sewa Rp200.000.

Kas akhir = Rp500.000 awal + Rp300.000 uang muka + Rp500.000 pelunasan − Rp50.000 pengembalian − Rp100.000 bahan − Rp200.000 sewa = **Rp950.000**. Jangan menambahkan lagi nilai lima sesi Rp750.000 ke kas. Bila pelanggan menjadwal ulang, pertahankan uang muka sebagai kewajiban layanan dan pindahkan jadwalnya. Jangan menghitung penjualan kedua.

### 4. Jasa dengan kapasitas terbatas · J2

Petugas tersedia 480 menit. Sebanyak 60 menit sudah dipesan di luar delapan permintaan baru. Ruang tersedia 360 menit. Setiap sesi memerlukan satu petugas dan satu ruang selama 60 menit. Petugas dapat menangani tujuh sesi tambahan, ruang hanya enam. Bila waktunya berimpit dan bisa dibagi menjadi sesi penuh, maksimal enam dari delapan permintaan terpenuhi. Dua perlu jadwal lain.

Menambah petugas saja tidak membuka ruang tambahan. Jika ruang bebas dalam potongan 30 menit, periksa jadwal sebenarnya sebelum menjanjikan sesi 60 menit. Sisihkan waktu perjalanan, persiapan dan pembersihan jika berlaku. Jangan memakai rumus stok bahan untuk jam kerja yang lewat dan tidak dapat disimpan.

### 5. Produk makanan, resep dan reputasi · M1–M3

Untuk tiap bahan wajib, kurangi stok fisik dengan stok rusak dan jatah pesanan lain yang terpisah. Jika jumlahnya bertentangan, minta hitung ulang. Bagi stok bebas dengan kebutuhan per porsi lalu bulatkan ke bawah. Batas produksi ialah jumlah porsi terendah dari seluruh bahan wajib, tenaga dan alat yang diperlukan. Kemasan wajib untuk pesanan kirim dapat berbeda dari makan di tempat.

| Keadaan | Hasil | Tindakan yang masuk akal |
|---|---|---|
| M1 · 10 kg beras, 1 kg dipesan dan 1 kg rusak. Bumbu 600 g. Per porsi perlu 100 g beras dan 10 g bumbu | Beras cukup untuk 80, bumbu 60. Dari 100 pesanan, 40 belum terpenuhi | Perlu **2 kg beras dan 400 g bumbu** untuk memenuhi semua. Tambahan bumbu saja hanya menaikkan batas ke 80 |
| M2 · 8 kg beras dan bumbu khas habis | Nol porsi resep asli dapat dipastikan | Tahan menu itu. Periksa pemasok yang bisa tiba sebelum memasak atau tawarkan menu lain dengan persetujuan pelanggan |
| M3 · Cabang Timur punya 5 kg beras dan 500 g bumbu untuk 50 pesanan | Semua stok tersebut diperlukan di Timur | Jangan menyarankan transfer ke Barat dengan mengorbankan 50 pesanan yang sudah dijanjikan |

Tandai komponen sebagai wajib, boleh diganti dengan syarat, atau pelengkap. Penggantian cabai atau saus dapat mengubah rasa khas, label dan kandungan alergen. Minta pemeriksaan mutu, biaya, alergi dan persetujuan pemilik. Jika janji produk berubah, minta persetujuan pelanggan sebelum meneruskan. Jika keamanan belum jelas, tahan bahan terkait. Jangan menilai kerusakan reputasi dalam rupiah tanpa bukti.

**Dua menu memakai bahan sama.** Stok bebas ayam 6 kg. Sebanyak 30 nasi ayam memerlukan 120 g per porsi dan 40 sup memerlukan 80 g per mangkuk. Total kebutuhan 6,8 kg. Jika nasi ayam sudah dijanjikan, sisanya 2,4 kg cukup untuk 30 sup. Kekurangan 10 sup. Menghitung tiap menu sendiri akan menjanjikan lebih banyak dari stok. Tanyakan prioritas jika urutannya belum ditentukan.

**Stok lama dan harga baru.** Harga pemasok berubah hari ini. Bahan yang sudah dibayar minggu lalu tidak menimbulkan arus kas baru saat dipakai. Untuk 90 porsi Rp10.500 dengan bahan 100 porsi yang dibayar minggu ini, kas akhir Rp1.145.000. Jika hanya membayar 90 porsi, hasil Rp1.215.000. Catat sisa sepuluh porsi sebagai persediaan bila masih layak. Jangan menilai bahan rusak sebagai penjualan.

### 6. Banyak cabang dan usaha berbeda · C1

Barat memiliki Rp600.000 dan Timur Rp200.000 dalam satu usaha. Barat mengirim Rp150.000 ke Timur dan membayar Rp20.000 untuk pengiriman. Setelah diterima, Barat memiliki Rp430.000 dan Timur Rp350.000. Gabungan menjadi Rp780.000. Hanya ongkir yang mengurangi kas gabungan. Cocokkan kedua sisi dengan satu nomor pemindahan. Selama belum diterima, tampilkan uang dalam perjalanan secara terpisah dan jangan gunakan untuk janji pembayaran di tujuan.

Pengelola Barat hanya melihat data dan pilihan yang diizinkan di Barat. Pemilik dapat melihat kedua cabang. Jika pemilik yang sama juga punya usaha grosir, dana grosir tetap terpisah. Minta pemilik memilih usaha sebelum mengambil contoh, membaca riwayat, menghitung atau membagikan laporan. Jangan menawarkan perpindahan lintas usaha sebagai pemindahan internal.

### 7. Harga, mutu dan waktu · H1–H6

Pada 7 Desember, bandingkan beras premium di Surabaya. Penawaran H1 Rp750.000 dan H6 Rp790.000 per 50 kg menghasilkan rentang Rp15.000–Rp15.800/kg. Untuk 20 kg selisih nilai pemakaian Rp16.000. Jika hanya bisa membeli satu karung utuh, selisih uang yang harus dikeluarkan Rp40.000 sebelum ongkir. Jangan memilih titik tengah tanpa alasan.

Harga eceran mutu medium di Jakarta (H2) memberi konteks terpisah. Penawaran lewat waktu (H3) hanya boleh dipakai sebagai riwayat. Berat hilang (H4) memerlukan pertanyaan. Berat nol (H5) harus diperbaiki. Gunakan [daftar sumber](references/harga.md) untuk memeriksa tanggal, lokasi, satuan, mutu dan jenis transaksi.

## Dari rekomendasi ke pembelajaran

Satu usulan harus bisa dijelaskan dengan urutan keadaan, bukti, asumsi, pilihan, risiko tersisa dan waktu tinjau. Bila pemilik menolak karena takut rasa berubah, simpan alasan hanya jika ia mengizinkan. Jangan menjadikannya larangan permanen untuk usaha lain. Bila pemasok mengubah tenggat, bekukan perbandingan lama untuk riwayat dan minta tinjauan atas perhitungan baru.

| Kejadian setelah keputusan | Catatan yang benar |
|---|---|
| Rencana disetujui, belum dilaporkan | Belum diketahui. Jangan menambah hitungan keberhasilan atau kegagalan |
| Hanya sebagian cabang menerapkan | Bandingkan bagian yang cocok jika perkiraan tersedia per cabang. Jika tidak, tandai belum sebanding |
| Uang aktual Rp1.220.000 terhadap perkiraan Rp1.250.000 | Kurang Rp30.000 dari perkiraan dan Rp10.000 dari cadangan Rp1.230.000. Tanya apa yang berubah |
| Angka diperbaiki menjadi Rp1.240.000 | Selisih terhadap perkiraan menjadi −Rp10.000. Hanya satu hasil efektif |
| Izin untuk memakai pengalaman dicabut | Hentikan pemakaian pada saran berikutnya. Jangan mengubah angka historis untuk membenarkan saran |

## Uji pemahaman sebelum memperluas lingkup

Minta peninjau menjelaskan mengapa G1 tidak menerima Rp1.800.000 tunai, mengapa J2 tidak membaik dengan menambah petugas, dan mengapa M2 tidak boleh menjual resep asli. Ulangi dengan mengubah satu syarat, misalnya pembayaran maju sehari atau bumbu baru datang setelah tenggat. Jawaban perlu berubah hanya pada bagian terdampak. Lihat [data dan cara memeriksa](testing/README.md) serta [aturan sistem](TSD.md).

## Ketika beberapa masalah muncul bersamaan

Terapkan kejadian menurut waktu dan asal. Pisahkan perubahan persediaan, uang yang sudah berpindah, tagihan yang masih menunggu dan pembatalan. Gunakan contoh berikut sebagai perluasan pembanding. Jangan menampilkan kemampuan inventaris lengkap sebelum data lot dan riwayatnya tersedia.

| Contoh | Urutan dan hitungan independen | Kesalahan yang dicegah |
|---|---|---|
| Diskon dan potongan kanal | 10 porsi × Rp12.000 = Rp120.000. Diskon 10% ditanggung toko mengurangi Rp12.000. Bila komisi 5% dari Rp108.000, hasil bersih sebelum biaya lain Rp102.600 | Jika laporan pembayaran sudah bersih, jangan kurangi komisi kedua kali. Periksa pihak penanggung promo dan tanggal dana cair |
| Produksi per kelompok | Satu adonan Rp120.000 menghasilkan 24 buah. Dua rusak, 20 terjual Rp8.000 dan dua masih layak. Penerimaan Rp160.000. Jika bahan dibayar minggu ini, arus bersih sebelum biaya lain Rp40.000 | Jangan membagi biaya dengan 24 lalu mengabaikan dua yang rusak. Biaya bahan per unit layak sekitar Rp5.455 hanya untuk perbandingan, bukan pengeluaran baru |
| Pembelian minimum dan keterlambatan | Butuh 20 kg sebelum Selasa. A menawarkan 50 kg Rp750.000 tiba Rabu. B menjual 20 kg dengan harga Rp16.000/kg dan ongkir Rp25.000 tiba Senin. B memerlukan Rp345.000 | Harga A per kg lebih rendah tetapi terlambat. Periksa waktu kedatangan dan kas yang harus tersedia sebelum menyarankan |
| Penjualan kredit dan retur sebagian | Tagihan Rp600.000. Pelanggan membayar Rp200.000 lalu mengembalikan barang senilai Rp120.000 dari bagian yang belum dibayar. Tagihan tersisa Rp280.000, uang masuk Rp200.000 | Retur bagian yang belum lunas tidak sama dengan uang keluar. Pisahkan barang yang perlu pemeriksaan |
| Bahan naik, volume turun dan ada ongkir | Awal Rp1.000.000, 90 × Rp10.500 diterima, 100 × Rp7.000 dibayar, biaya tetap Rp100.000 dan ongkir tambahan Rp25.000. Kas Rp1.120.000, kurang Rp110.000 dari batas | Jangan menghitung ongkir lagi jika harga sudah termasuk pengiriman. Jangan menjanjikan penghematan dari sepuluh porsi yang sudah dibeli |

Bila satu pilihan melanggar keamanan produk, batas keras itu mengalahkan nilai uang. Jika dua pilihan sama layak, jelaskan sisa uang terendah, biaya tambahan dan syarat waktunya. Bila keduanya sama, minta pemilik menentukan prioritas. Jangan menebak kemungkinan permintaan tanpa riwayat yang relevan.
