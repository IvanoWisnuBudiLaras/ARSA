# Kebutuhan bisnis ARSA

Status acuan kebutuhan bisnis · Versi 0.1 · Penanggung jawab Tim ARSA · Diperbarui 17 Desember 2026

Tim produk menggunakan dokumen ini untuk memilih keputusan usaha yang layak dibantu oleh Asisten Resiliensi dan Strategi Adaptif (ARSA). Hipotesis awalnya, pemilik usaha mikro, kecil, dan menengah (UMKM) perlu mengetahui kapan kenaikan biaya menggerus kas dan tindakan mana yang masih terjangkau.

## Keputusan yang perlu dibantu

Pemilik warung yang membeli bahan setiap pagi bisa melihat penjualan tetap ramai meski uang untuk belanja besok berkurang. Harga bahan, keterlambatan pemasok, turunnya permintaan, piutang terlambat dan biaya tetap memengaruhi kas melalui jalur berbeda. Peringatan umum sulit dipakai tanpa hubungan ke produk, waktu pembayaran dan saldo usaha.

Pengguna utama ialah pemilik atau pengelola yang menentukan harga, pembelian dan cadangan kas lewat ponsel. Pencatat transaksi dapat membantu mengisi profil jika diberi hak. Keputusan berisiko tetap pada pemilik.

## Nilai dan lingkup

ARSA menghubungkan bukti risiko dengan komponen biaya usaha, menghitung dampak, lalu membandingkan pilihan pada periode yang sama. Pemilik dapat menelusuri angka ke sumber dan mengoreksi asumsi. Agen menyusun langkah berikutnya dan meminta konfirmasi. Pengguna tetap bisa menilai hasil saat layanan AI terganggu.

Prioritas awal satu usaha, rupiah, satu periode, satu guncangan harga dan pilihan respons. Gunakan data sintetis untuk demonstrasi. Pembukuan lengkap, transaksi uang, pemesanan otomatis dan jaminan hasil usaha berada di luar batas awal. Lihat [alur kandidat](PRD.md).

## Ukur manfaat

Tim perlu menyepakati target setelah mengukur kondisi awal pada kasus yang sama, dengan dan tanpa bantuan ARSA.

| Tujuan | Ukuran dan cara mengukur |
|---|---|
| Risiko dipahami | Proporsi peserta yang dapat menyebut penyebab, periode dan dampak kas dengan benar setelah membaca hasil |
| Keputusan lebih cepat | Median waktu sejak profil lengkap sampai memilih atau menolak opsi dengan alasan. Laporkan peserta yang berhenti secara terpisah |
| Angka dapat dipercaya | Proporsi contoh uji yang cocok dengan hitung manual menurut [aturan pembulatan](PLD.md). Selisih tak terjelaskan menghalangi rilis |
| Saran dapat dijalankan | Jumlah tindakan yang dikonfirmasi terlaksana dibagi rencana yang disetujui dan jatuh tempo. Pisahkan hasil yang belum dilaporkan |

## Batas bukti

Kualitas hasil bergantung pada kelengkapan data, umur sumber, dan kesesuaian satuan. Harga baru dapat mengubah permintaan. Volume tetap adalah asumsi yang harus terlihat. Uji pemahaman dengan pemilik usaha sebelum memperluas segmen. Kebutuhan kompetisi mengikuti [bukti resmi](competition/README.md).

## Siapa yang menjadi prioritas

Mulai dengan pemilik warung yang ikut melayani pelanggan, membeli bahan mingguan dan menentukan harga sendiri. Ia bisa memberi contoh keputusan, harga dan batas uang belanja tanpa pembukuan lengkap. Grosir, jasa dan usaha dengan cabang menyediakan pengujian pembanding untuk menemukan batas pendekatan. Jangan menarik kesimpulan seluruh UMKM dari satu jenis warung.

| Cara kerja saat ini | Masalah yang hendak diuji | Manfaat yang harus terlihat |
|---|---|---|
| Membandingkan nota dan mengingat harga kemarin | Perubahan harga terlihat, tetapi jumlah yang harus dibayar bergantung pada stok dan kemasan | Pemilik dapat menjelaskan kapan perubahan harga menyentuh kas |
| Mengubah angka di kalkulator atau lembar kerja | Asumsi jumlah terjual dan jumlah dibeli bisa tertukar | Dua pilihan dapat dibandingkan tanpa kehilangan angka awal |
| Bertanya kepada asisten umum | Jawaban meyakinkan bisa tidak memiliki sumber atau tidak cocok dengan uang yang tersedia | Pemilik mengenali bukti dan dapat menolak pilihan yang melanggar batas |
| Mengingat hasil keputusan sebelumnya | Rencana yang belum dilakukan bisa dianggap berhasil | Pemilik membandingkan satu prediksi dengan realisasi yang benar dan dapat mengoreksinya |

## Cara memvalidasi nilai

1. Minta peserta menceritakan keputusan terakhir ketika bahan naik atau pesanan sepi. Catat langkah sebenarnya, waktu, sumber dan kesulitan tanpa mengarahkan ke solusi tertentu. Minta izin sebelum merekam. Jangan memasukkan identitas atau transaksi nyata ke Git.
2. Siapkan dua kasus setara dari data sintetis. Ubah urutan penggunaan cara lama dan ARSA antar peserta. Mulai waktu setelah data tersedia dan berhenti ketika peserta dapat memilih atau menolak dengan alasan. Catat bantuan yang dibutuhkan.
3. Minta peserta menyebut penyebab, periode, angka pembanding, batas yang gagal dan tindakan berikutnya. Nilai penjelasan secara terpisah dari pilihan yang disukai tim. Peserta yang menolak alasan lemah dapat menunjukkan pemahaman yang baik.
4. Laporkan jumlah orang yang memulai, berhenti, menyelesaikan dan kembali. Beri penyebut setiap proporsi. Hitung selisih waktu berpasangan, laporkan median, serta pisahkan pengamatan terbatas dari klaim umum.
5. Saat ada tindak lanjut, pisahkan tindakan yang dilaksanakan dari yang ditunda. Bandingkan selisih absolut uang akhir hanya pada pasangan periode sebanding. Jangan menganggap satu perubahan omzet disebabkan oleh ARSA.

**Aturan keputusan tim.** Jika pemilik salah membedakan kas dari keuntungan, perbaiki penjelasan sebelum menambah fitur. Bila proyeksi benar tetapi pilihan tidak bisa dikerjakan, tinjau kapasitas dan tenggat. Jika bantuan AI tidak meningkatkan pemahaman dibanding jalur manual, pertahankan jalur manual dan uji ulang bagian yang gagal. Tim menyepakati sasaran numerik sebelum percobaan berikutnya berdasarkan pengamatan awal. Belum ada bukti peningkatan laba yang terukur.

**Sesudah kompetisi.** Prioritaskan masalah yang benar-benar diamati, ukur biaya layanan per keputusan selesai dan uji kemampuan pengguna kembali tanpa bantuan. Pertimbangkan pemantauan berkala dan editor laporan setelah bukti menunjukkan kebutuhan tersebut serta hak penggunaan datanya jelas.
