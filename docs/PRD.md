# Kebutuhan produk ARSA

Status usulan · Versi 0.1 · Penanggung jawab Tim ARSA · Diperbarui 17 Desember 2026

Pemilik tugas dan peninjau memakai kriteria berikut untuk menguji satu perjalanan pemilik warung dari perubahan harga sampai keputusan. Semua kemampuan masih kandidat. **Fitur wajib kompetisi belum terverifikasi.** [Peta kompetisi](competition/README.md) memisahkan syarat resmi dan prioritas internal.

P0 menutup alur utama demo. P1 memperbaiki hasil setelah pengguna kembali. Gunakan [contoh warung](PLD.md) sebagai acuan lintas modul.

## A · Business Digital Twin — P0, mulai di sini

Pemilik ingin tahu produk mana yang bergantung pada suatu bahan. Ia memasukkan saldo, periode, produk, volume, harga jual, biaya tetap, resep dan pemasok. Ia memeriksa ringkasan lalu menyimpan versi profil.

AI mengusulkan pemetaan nama bahan dan menanyakan satuan ambigu. Program memvalidasi satuan, membentuk hubungan bahan dan produk, lalu menghitung kondisi awal. Jika biaya hilang, simpan draf dan sorot isian. Dilarang menganggap nilai kosong sebagai nol. Bergantung pada identitas dan isolasi usaha.

**A1.** Profil contoh menghasilkan saldo akhir Rp1.300.000 dan menautkan bahan ke produk yang benar. **A2.** Satuan yang tidak sepadan menghalangi simulasi sampai dikoreksi. Usaha lain tidak dapat memuat versi profil ini.

## B · Predictive Risk Intelligence — P0, setelah A

Pemilik menerima kabar harga naik. Ia memasukkan penawaran bertanggal atau memilih sumber yang diizinkan. Hasil memuat risiko, sumber, periode, produk terdampak, tingkat keyakinan dan potensi selisih kas.

AI mengekstrak klaim dan menjelaskan kaitannya. Program memeriksa sumber, masa berlaku, kecocokan bahan dan paparan. Jika bukti bertentangan, tampilkan rentang dan minta konfirmasi. Bergantung pada A dan kebijakan sumber.

**B1.** Perubahan Rp1.000 per porsi pada 100 porsi menandai potensi penurunan Rp100.000. **B2.** Bahan tanpa hubungan tidak memicu peringatan usaha. Kutipan kedaluwarsa diberi label dan tidak menjadi fakta harga terkini.

## C · Counterfactual Simulation — P0, setelah A dan B

Pemilik membandingkan membiarkan harga jual tetap dengan menaikkannya. Ia menyesuaikan harga atau volume lalu melihat perubahan kas relatif terhadap skenario acuan.

AI mengusulkan alternatif beserta asumsi permintaan. Program menghitung ulang setiap opsi dari versi profil yang sama. Input negatif yang tidak valid atau profil yang berubah menghentikan perbandingan. Muat ulang profil dan minta pengguna meninjau asumsi. Bergantung pada mesin hitung dan risiko B.

**C1.** Contoh menghasilkan Rp1.200.000 tanpa tindakan dan Rp1.250.000 dengan penyesuaian. **C2.** Mengubah satu opsi tidak mengubah acuan. Versi dan input identik menghasilkan angka identik.

## D · Autonomous Recovery Agent — P0 terbatas, setelah C

Pemilik ingin langkah yang bisa dilakukan hari ini. Ia menetapkan batas kas dan tindakan yang diizinkan. Agen memilih alat, membandingkan hasil C, lalu menyusun draf tindakan berisi biaya, manfaat, tenggat dan alasan. Pemilik dapat menyetujui, mengubah atau menolak.

Program membatasi alat, biaya dan langkah, memvalidasi izin serta menyimpan keputusan sekali. Saat penyedia AI gagal, tampilkan perbandingan terakhir dan opsi menyusun rencana manual. Bergantung pada C, registri alat dan otorisasi pemilik.

**D1.** Pada batas Rp1.230.000, hanya opsi Rp1.250.000 dari dua respons tadi memenuhi batas. Jejak alat memperlihatkan asal angka. **D2.** Penolakan, izin kedaluwarsa atau pengiriman ulang tidak memicu efek eksternal. Demo berakhir pada rencana tersimpan.

## E · Continuous Learning Loop — P1, setelah D

Pemilik ingin saran berikutnya mempertimbangkan hasil nyata. Ia membuka rencana yang disetujui, mengisi realisasi dan mengonfirmasi apakah tindakan dijalankan. Hasil menampilkan selisih terhadap proyeksi dan usulan revisi asumsi.

AI merangkum pola tanpa menganggap hubungan sebab akibat. Program memasangkan periode, menyimpan bukti konfirmasi dan menghitung selisih. Tunda pembaruan saat data tidak lengkap atau konfirmasi dicabut. Bergantung pada D dan kebijakan retensi.

**E1.** Realisasi Rp1.220.000 terhadap Rp1.250.000 menghasilkan selisih −Rp30.000. **E2.** Draf, periode berbeda dan konfirmasi ganda tidak menambah sampel. Pengguna dapat mengoreksi hasil dan menonaktifkan personalisasi.

## Peningkatan setelah inti stabil

Evaluasi antarmuka adaptif lanjutan, prediksi statistik, optimasi banyak kendala dan konektor tindakan eksternal hanya setelah A–D teruji. Gunakan [registri komponen](ui/DSD.md) untuk setiap tampilan yang dipilih agen.
