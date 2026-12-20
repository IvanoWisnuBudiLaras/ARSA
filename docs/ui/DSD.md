# Sistem desain ARSA

Status usulan · Versi 0.2 · Penanggung jawab Tim ARSA · Diperbarui 20 Desember 2026

Perancang dan pengembang membantu pemilik UMKM menjawab tiga pertanyaan di ponsel. Apa yang berubah? Berapa uang yang tersisa? Apa yang bisa saya lakukan?

## Urutan layar

Mulai dari satu ringkasan keputusan. Contoh judul **Uang belanja kurang Rp30.000 dari batas aman**. Di bawahnya tampilkan periode, penyebab, keyakinan dan tombol **Bandingkan pilihan**. Tampilkan sumber, rincian rumus dan riwayat saat diminta. Pakai satu tabel untuk membandingkan opsi. Hindari kartu terpisah yang memaksa pengguna mengingat angka antarlayar.

Navigasi utama berisi **Usaha**, **Risiko** dan **Rencana**. Simulasi terbuka dari risiko terkait. Tombol kembali mempertahankan draf. Sebelum menyimpan keputusan, tampilkan usaha, periode, perubahan, biaya, asumsi dan pilihan **Ubah**, **Tolak**, **Setujui rencana**.

## Aturan visual

- Gunakan sans-serif sistem, teks isi 16 px dengan tinggi baris 1,5, judul 24 px dan angka utama 32 px. Gunakan angka tabular rata kanan, format Indonesia dan tanda perubahan eksplisit.
- Gunakan latar putih, teks #17212B, aksi #075985, stabil #166534, waspada #92400E, kritis #991B1B dan informasi belum lengkap #475569. Sertakan label dan ikon. Uji kontras teks normal minimal 4,5 banding 1.
- Mulai dengan satu kolom pada 320 px, tepi 16 px dan jarak kelipatan 4 px. Pada lebar 768 px ke atas, sejajarkan input dengan hasil bila muat. Susun ulang per baris di layar sempit. Pertahankan target sentuh minimal 44 × 44 px, fokus terlihat dan urutan keyboard logis.
- Tampilkan acuan, opsi dan garis cadangan pada skala sama. Sertakan nilai teks dan tabel yang bisa dibaca pembaca layar. Bedakan rentang prediksi dari data observasi menggunakan pola dan label.

## Interaksi dan pemulihan

Masukan harga dan volume memiliki satuan, batas, isian angka dan tombol pulihkan acuan. Perbarui perbandingan setelah validasi. Abaikan respons lama jika input sudah berubah. Bacakan hasil akhir melalui wilayah status. Pisahkan tindakan menghitung dari persetujuan.

| Kondisi | Respons |
|---|---|
| Memuat | Pertahankan ruang hasil dan tandai angka lama sebagai belum diperbarui. Blokir persetujuan |
| Kosong | Sebut satu data yang diperlukan dan buka isian terkait |
| Gagal | Pertahankan draf, jelaskan penyebab dengan bahasa usaha dan tawarkan coba lagi atau hitung manual |
| Berhasil | Konfirmasi tindakan dan periode. Tampilkan rencana tersimpan serta status pelaksanaan terpisah |

## Registri komponen agen

Klien memetakan tipe dan versi ke komponen lokal. Server dan klien memvalidasi skema tertutup, panjang teks, nilai enumerasi, versi dan hak akses. Ambil angka dari hasil program berdasarkan ID terotorisasi.

| Tipe versi 1 | Properti yang diizinkan | Interaksi lokal |
|---|---|---|
| RiskSummary | risk_id | Buka sumber atau bandingkan |
| ScenarioComparison | simulation_id, option_ids | Ubah asumsi atau pulihkan acuan |
| PlanReview | plan_id, revision | Buka dialog konfirmasi manusia |

Tolak HTML, skrip, URL arbitrer, handler, properti asing dan tipe tak dikenal. Jika validasi gagal, tampilkan ringkasan teks aman dan navigasi manual. Agen tidak dapat menyetujui rencana. Komposisi layar dinamis lanjutan menunggu [kriteria inti](../PRD.md).

## Ruang kerja yang mengikuti ukuran layar

Tujuannya agar pemilik dapat melihat bukti saat berbicara dengan asisten, membandingkan pilihan tanpa kehilangan percakapan, lalu mengambil keputusan dari konteks yang sama. Pola percakapan dan panel kerja mengambil inspirasi dari ChatGPT, Gemini dan Claude. Uji keterbacaan angka rupiah dan pemakaian satu tangan dengan pemilik usaha. Lebar berikut merupakan titik awal pengujian. Bila tulisan diperbesar atau ruang menyempit, kurangi jumlah panel.

| Ruang tersedia | Navigasi dan percakapan | Bukti, lembar kerja atau laporan |
|---|---|---|
| 320–767 px | Satu layar aktif. Nama usaha dan periode di atas. Riwayat dari tombol berlabel. Navigasi Usaha, Risiko, Rencana di bawah saat papan ketik tertutup | Buka satu halaman penuh dengan tombol kembali ke percakapan. Pertahankan posisi pesan, pilihan, nilai yang belum disimpan dan fokus |
| 768–1199 px | Riwayat dapat dilipat. Percakapan menjadi panel utama. Bila dua panel tidak cukup lebar, ganti antara Percakapan dan Perbandingan | Panel samping untuk bukti singkat. Beri ruang penuh pada tabel lebar, dokumen dan dialog persetujuan |
| Mulai 1200 px | Riwayat di kiri, percakapan di tengah. Panel kiri bisa ditutup. Saat belum ada bukti, pusatkan percakapan | Panel kerja kanan dapat dibuka, diubah lebarnya dan ditutup. Jika area baca tidak cukup, lipat riwayat terlebih dahulu. Sediakan kontrol keyboard untuk pemisah |

Sketsa berikut menunjukkan informasi yang tetap terlihat saat pemilik mencoba 90 porsi. Status yang ditampilkan ialah perkiraan untuk penjualan dan pembelian yang sama-sama turun.

```text
Desktop
┌────────────────┬────────────────────────────┬───────────────────────────────┐
│ Dapur Barat    │ 7–13 Desember              │ Bandingkan pilihan            │
│ Percakapan baru│                            │ Harga per porsi   Rp10.500    │
│ Hari ini       │ Jika terjual 90 porsi,     │ Terjual           90 porsi    │
│ Harga bahan    │ uangmu kurang Rp15.000.    │ Bahan dibeli      90 porsi    │
│                │                            │ Uang akhir        Rp1.215.000 │
│ Usaha          │ Bahan sudah dibeli untuk   │ Batas aman        Rp1.230.000 │
│ Risiko         │ berapa porsi?              │ Lihat cara menghitung         │
│ Rencana        │ Tulis pertanyaan           │ Tinjau pilihan                │
└────────────────┴────────────────────────────┴───────────────────────────────┘

Ponsel · setelah membuka perbandingan
┌────────────────────────────────────┐
│ Kembali ke percakapan              │
│ Dapur Barat · 7–13 Desember        │
│ Kurang Rp15.000 dari batas aman    │
│ Uang akhir            Rp1.215.000  │
│ Batas aman            Rp1.230.000  │
│ Terjual                  90 porsi  │
│ Bahan dibeli             90 porsi  │
│ Lihat cara menghitung              │
│ Tinjau pilihan                     │
└────────────────────────────────────┘
```

### Alur dan keadaan tiap layar

| Layar | Aksi utama dan informasi minimum | Pemulihan |
|---|---|---|
| Masuk dan pilih usaha | Verifikasi kontak, pilih usaha lalu cabang. Tampilkan status akses dalam bahasa sehari-hari | Kode habis masa berlaku dapat diminta ulang. Saat dibatasi, tampilkan waktu coba lagi dan bantuan |
| Usaha baru | Mulai dari nama, kegiatan, minggu dan satu produk atau layanan. Biarkan pengguna menunda rincian | Tunjukkan isian yang sudah tersimpan dan yang masih kurang. Jangan mengisi angka contoh pada akun pengguna |
| Percakapan | Tawarkan pertanyaan terkait keadaan usaha yang benar-benar tersedia. Masukan boleh beberapa baris. Bedakan kirim, hentikan jawaban dan hapus draf | Hentikan aliran tanpa menghapus pertanyaan. Saat gagal, pertahankan teks dan sediakan hitung manual |
| Risiko | Tampilkan waktu, dampak, batas yang terlewati, keyakinan dan tautan bukti. Pisahkan kendala mutu dari sisa kas | Jika harga lama, tampilkan tanggal dan tindakan untuk menggantinya. Tanpa bukti, minta harga pemasok |
| Perbandingan | Sinkronkan tabel, grafik, pilihan aktif dan penjelasan. Tampilkan biaya yang sudah terlanjur dibayar | Tawarkan pulihkan nilai awal. Setelah angka berubah, tandai hasil lama sampai perhitungan selesai |
| Rencana | Sebelum menyimpan, tunjukkan usaha, lokasi, periode, biaya, dampak, asumsi dan jadwal tinjau | Jika revisi berubah, jelaskan angka yang berbeda. Pisahkan tombol menolak dari tombol kembali |
| Hasil | Perlihatkan perkiraan dan kenyataan pada periode sama. Minta izin sebelum memakai pengalaman | Koreksi mengganti hasil efektif. Pencabutan izin dapat dilakukan dari catatan terkait |
| Administrasi | Halaman terpisah menampilkan kesehatan layanan, batas penggunaan dan antrean tinjauan | Jangan menampilkan angka usaha atau tombol masuk sebagai pemilik. Minta verifikasi ulang untuk perubahan akses |

**Saat berpindah perangkat atau cabang.** Simpan pilihan panel dan posisi baca menurut pengguna, usaha, cabang dan percakapan. Simpan draf privat hanya melalui jalur yang diizinkan. Saat berganti cabang kosongkan layar lama sebelum memuat hasil baru. Jika akses dicabut, hapus data tampilan dan pindahkan fokus ke pemilih usaha. Jangan memulihkan draf dari akun sebelumnya.

### Percakapan panjang dan halaman berat

1. Ambil halaman pesan terbaru menggunakan kursor waktu dan ID stabil. Muat halaman sebelumnya saat mendekati awal atau ketika pengguna memilih **Muat pesan sebelumnya**. Hindari mengunduh seluruh riwayat saat masuk. Bedakan daftar percakapan dari daftar pesan.
2. Gunakan virtualisasi vertikal pada daftar yang panjang. Render item terlihat dan sedikit area penyangga. Ukur tinggi sesudah teks, gambar, font dan tabel selesai dimuat. Simpan ID pesan jangkar dan jarak dari tepi atas. Setelah menyisipkan pesan lama atau mengubah lebar, pulihkan posisi berdasarkan jangkar.
3. Bila pengguna membaca pesan lama, jangan memaksa gulir ke akhir. Tampilkan **Ke pesan terbaru** beserta jumlah pesan masuk. Ikuti aliran otomatis hanya jika pengguna berada di akhir. Gabungkan pembaruan teks per bingkai dan jangan memproses ulang seluruh percakapan untuk setiap potongan.
4. Pertahankan elemen yang memiliki fokus, seleksi teks, atau suntingan aktif. Sediakan pencarian seluruh riwayat yang diizinkan dan muat hasil di sekitar pesan tujuan. Beri alternatif berpindah halaman yang bekerja dengan pembaca layar. Umumkan selesainya jawaban, bukan setiap potongannya.
5. Untuk lembar kerja besar, virtualisasikan baris dan kolom bila diperlukan. Pertahankan judul, satuan, kolom identitas dan sel yang disunting. Salin, pencarian, ekspor dan total menggunakan keseluruhan data yang berhak diakses, termasuk sel di luar layar. Simpan perubahan sebelum melepas sel.
6. Tunda pemuatan editor, pustaka grafik dan pratinjau berkas sampai dibuka. Batasi cache halaman dan lampiran. Saat berpindah, lepaskan editor, pemantau ukuran, timer, URL sementara, langganan dan proses latar. Batalkan permintaan usang. Virtualisasi elemen saja tidak membatasi jumlah data yang tersimpan.
7. Hormati pilihan pengurangan gerak dan pembesaran huruf. Papan ketik ponsel tidak boleh menutup kolom aktif atau tombol kirim. Beri ruang aman di tepi bawah. Jangan mengunci orientasi. Pada grafik sediakan ringkasan pembaca layar dan tabel angka lengkap.

### Ruang laporan yang diusulkan

Pemilik membuka perbandingan dari pesan, memilih **Buat laporan**, lalu menyunting paragraf dan jumlah porsi. Label perubahan yang belum tersimpan tetap terlihat. Perubahan sel menghitung ulang tabel dan grafik. Tandai paragraf lama yang menyebut angka berbeda dan tawarkan tinjauan per paragraf. Jangan mengganti tulisan pengguna diam-diam. Jika penyimpanan bertabrakan, tampilkan kedua versi dan biarkan pemilik memilih. Beri pratinjau cetak dan periksa pemotongan tabel sebelum unduhan. Kembali ke percakapan harus membuka pesan asal.

### Bukti sebelum menyetujui desain

| Skenario uji usulan | Hasil yang harus terlihat |
|---|---|
| 320, 390, 768 dan 1440 px. Ulangi pada pembesaran 200% dan dengan keyboard | Uang dan tanda negatif tetap utuh, tidak ada gulir mendatar seluruh halaman. Tabel lebar boleh bergulir di wadah sendiri |
| 10.000 pesan campuran, satu jawaban panjang, grafik dan lampiran. Muat halaman lama tiga kali | Pesan jangkar tetap terlihat. Jumlah elemen aktif mengikuti area baca. Pencarian dapat membuka pesan di luar halaman awal |
| Pesan baru tiba saat membaca pesan ke-50. Ubah ukuran panel lalu putar ponsel | Posisi tidak meloncat, fokus bertahan dan tersedia jalan ke pesan terbaru |
| Buka dan tutup laporan besar 20 kali dengan data sama | Catat waktu buka, jumlah elemen terlepas, penggunaan memori setelah stabil dan proses aktif. Periksa objek yang masih tertahan bila jumlah terus tumbuh |
| Pilih cabang lain saat jawaban sedang datang, lalu keluar dan masuk memakai akun lain | Tidak satu pun pesan, judul, angka, lampiran atau draf pengguna lama tampil |
| Layanan lambat, harga lama dan satu opsi gagal | Pilihan lain tetap bisa dibaca. Hasil usang tidak dapat disetujui. Ulangi hanya bagian yang gagal |

Ukuran data di atas adalah beban uji, bukan hasil pengukuran. Rekam perangkat, peramban, versi, kondisi jaringan, waktu respons interaksi, jeda gulir dan profil memori. Tetapkan batas setelah pengukuran awal. Bandingkan revisi pada beban yang sama.

## Perilaku komponen yang harus konsisten

| Komponen | Isi dan perilaku | Saat tidak dapat digunakan |
|---|---|---|
| Pemilih usaha dan periode | Label selalu terlihat. Tunjukkan lokasi sebelum tanggal. Pindahkan fokus ke judul layar setelah pilihan berubah | Minta keputusan untuk draf yang belum disimpan. Jangan menampilkan angka tempat sebelumnya |
| Isian rupiah | Tampilkan Rp dan ribuan Indonesia saat selesai menyunting. Pertahankan posisi kursor. Beri contoh format saat kosong, bedakan nol dari kosong | Tuliskan alasan di dekat kolom dan hubungkan ke pembaca layar. Jangan membulatkan diam-diam atau mengganti salah ketik menjadi nol |
| Ringkasan | Satu kalimat utama, uang akhir, batas, selisih bertanda, periode dan dasar perhitungan | Bila baru ada uang awal dan biaya tetap, tulis “Sisa setelah biaya tetap”. Jangan mengklaim prediksi lengkap |
| Sumber | Nama penerbit atau pemasok, tanggal harga, lokasi, mutu, satuan, tingkat keyakinan dan tautan bila tersedia | Tampilkan “Harga lama” atau “Belum ada tanggal”. Sediakan masukan manual |
| Persetujuan | Nama usaha, revisi, angka akhir, biaya dan akibat. Fokus awal pada ringkasan. Pengguna bisa menutup tanpa menyetujui | Saat mengirim, umumkan status. Jika hasil belum pasti, periksa keputusan tersimpan sebelum menerima percobaan berikutnya |
| Umpan balik | Tampilkan tindakan yang berhasil bersama waktu dan objeknya. Pesan kesalahan bertahan sampai dapat dibaca | Gunakan teks pemulihan yang konkret tanpa kode internal. Kembalikan fokus setelah dialog ditutup |

Uji seluruh komponen pada [perjalanan pengguna](perjalanan.md) dengan nama panjang, angka negatif, nilai besar, data kosong, input papan ketik dan teknologi bantu. Periksa kontras tampilan normal, fokus, kegagalan dan status dipilih. Animasi tidak boleh menjadi satu-satunya petunjuk perubahan.
