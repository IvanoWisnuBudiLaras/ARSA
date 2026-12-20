# Perjalanan pengguna dan keadaan layar

Panduan desain dan pengujian untuk [PRD](../PRD.md). Gunakan [DSD](DSD.md) untuk ukuran, panel, komponen dan aksesibilitas. Tiga bagian utama ialah Usaha, Risiko dan Rencana. Layar lain di bawah merupakan sasaran desain yang perlu dibuktikan satu per satu.

## Pemilik baru sampai keputusan pertama

| Tahap | Isi dan tindakan utama | Ketika gagal atau kembali | Tanda selesai |
|---|---|---|---|
| Masuk | Minta alamat kontak lalu kode sekali pakai. Jelaskan tujuan pengiriman | Beri waktu pengiriman ulang dan bantuan. Jangan mengungkap apakah kontak sudah terdaftar | Pemilik melihat usaha yang boleh diakses atau ajakan membuat usaha |
| Usaha pertama | Nama, jenis kegiatan, zona waktu, cabang pertama dan minggu | Pertahankan isian yang sah. Bila ada dua cabang dengan nama mirip, tampilkan wilayah | Nama usaha dan minggu tetap terlihat saat berpindah layar |
| Keadaan awal | Uang di tangan, batas aman dan biaya tetap. Jelaskan beda uang dengan laba | Bedakan kosong dan nol. Jangan menghitung penjualan yang belum dicatat | Pemilik melihat uang setelah biaya tetap dengan label yang tepat |
| Produk atau layanan | Isi harga jual, jumlah, bahan, satuan dan pemasok. Untuk jasa, catat ruang, waktu dan petugas bila tersedia | Bila isi karung belum diketahui, simpan draf. Jangan menebak berat atau menggandakan bahan | Ringkasan menunjukkan asal biaya dan bagian yang belum lengkap |
| Impor lanjutan | Pilih berkas, periksa hasil bacaan per baris dan setujui yang benar | Tandai duplikat, jenis berkas tidak didukung, batas ukuran dan bagian meragukan. Batal tidak mengubah catatan | Tampilkan jumlah diterima, dilewati dan perlu diperiksa |
| Sahkan profil | Perlihatkan ringkasan minggu dan pengaruh biaya | Jika catatan diubah di tempat lain, tampilkan perbedaan dan minta pemeriksaan | Setelah dibuka ulang, angka yang disahkan sama. Draf baru tidak menghapusnya |
| Risiko | Buka sumber harga, tanggal, mutu, lokasi dan pengaruh pada produk | Sumber lama diberi tanggal. Dua sumber berbeda ditampilkan berdampingan. Minta pilihan | Pemilik dapat menjelaskan kekurangan terhadap cadangan dan perubahan dari acuan |
| Bandingkan | Tampilkan tanpa tindakan, harga baru dan dampak jika pembeli berkurang | Simpan nilai asli untuk dipulihkan. Saat angka berubah, hentikan persetujuan hasil lama | Pemilik tahu jumlah dibeli, jumlah terjual dan uang akhir untuk setiap pilihan |
| Minta saran | Tetapkan tujuan, tindakan yang diizinkan dan batas uang. Beri tombol hentikan | Saat bantuan gagal, tetap bisa membuat rencana dari perbandingan. Jangan menyisipkan jawaban palsu | Terlihat sumber, langkah pemeriksaan, biaya, waktu dan risiko yang tersisa |
| Putuskan | Ubah, tolak atau setujui setelah meninjau nama usaha, periode dan syarat | Ketukan ganda tidak menggandakan keputusan. Saat sambungan putus, tampilkan status belum pasti dan periksa ulang | Keputusan muncul satu kali di Rencana. Pelaksanaan masih perlu dilaporkan |

## Kunjungan berikutnya dan kendali data

- **Hasil.** Pemilik memilih dilakukan, tidak dilakukan atau belum diketahui. Hanya bandingkan kejadian pada minggu dan usaha yang sesuai. Bila belum ada hasil, tampilkan waktu tinjau dan biarkan pemilik kembali tanpa mengarang angka.
- **Koreksi.** Perlihatkan nilai lama, nilai baru dan pengaruh pada selisih. Setelah konfirmasi, tampilkan satu hasil berlaku. Perkiraan awal tetap dapat dibaca.
- **Ingatan.** Tunjukkan hal yang diingat, sumber, tujuan dan cakupannya. Pemilik dapat mengubah atau melupakan satu catatan, atau menghentikan penggunaan pengalaman. Periksa perubahan dengan memulai percakapan baru.
- **Ganti cabang.** Hentikan pekerjaan layar lama, sembunyikan seluruh data dan muat izin lokasi baru. Jangan memindahkan draf atau pilihan secara otomatis. Kembali dari tautan lama harus memeriksa izin kembali.
- **Keluar.** Minta keputusan untuk draf belum disimpan. Setelah keluar, tombol kembali dan riwayat peramban tidak boleh menampilkan catatan usaha.
- **Hapus akun.** Jelaskan apa yang terhapus dan data bersama yang perlu dialihkan. Minta verifikasi ulang. Pemilik tunggal harus menentukan nasib usaha sebelum penghapusan. Beri tanda terima permintaan dan status yang dapat diperiksa. Jangan mengaku data sudah terhapus saat baru masuk antrean.

## Contoh jalur keputusan yang harus berbeda

**Pemilik memilih syarat 100 porsi.** Perhitungan menunjukkan Rp1.250.000. Sampaikan bahwa cadangan terlampaui Rp20.000 dengan asumsi itu. Perlihatkan juga risiko 90 porsi. Pemilik boleh menyimpan pilihan setelah membaca syarat.

**Pemilik mewajibkan 90 dan 100 porsi sama-sama cukup.** Tidak ada pilihan yang memenuhi seluruh syarat. Jelaskan kekurangan terdekat. Tawarkan meninjau pasokan atau jumlah yang dibeli. Jangan menyembunyikan syarat yang gagal atau mengganti batas aman.

**Pengelola mencoba menyetujui.** Ia dapat menyiapkan perbandingan di cabang yang diizinkan. Jelaskan bahwa keputusan perlu pemilik. Jangan beri kesan persetujuan sudah tercatat. Jika haknya dicabut, tutup rincian dan kembalikan ke pemilih usaha.

**Super admin meninjau gangguan.** Buka status layanan dan antrean tanpa isi percakapan, dokumen atau nominal usaha. Ketika perlu bantuan, tampilkan cara meminta izin terbatas. Jangan menyediakan jalan masuk sebagai pemilik.

## Pemeriksaan layar

Untuk tiap langkah, ambil bukti kosong, memuat, berhasil dan gagal pada layar sempit dan lebar. Uji keyboard saja, fokus setelah kesalahan, pembaca layar, pembesaran 200%, rotasi layar dan pemulihan setelah muat ulang. Periksa satuan dibacakan bersama nilai, warna memiliki padanan teks dan tombol menyatakan akibat. Saat panel tertutup, fokus kembali ke kontrol pembuka. Bila kontrol itu hilang, arahkan ke judul kelompok terkait.
