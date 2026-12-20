# Roadmap ARSA · Next.js, FastAPI dan pembelajaran AI

Keputusan tim per 20 Desember 2026. Gunakan [peta issue](urutan-issue.md) untuk prasyarat rinci dan [TSD](../TSD.md) untuk kontrak. Urutan ini menjelaskan kapan suatu kemampuan boleh dipakai. Status tiap issue dan bukti pada revisi terakhir menentukan apa yang sudah tersedia.

## Satu perjalanan yang menjadi acuan

Pemilik bertanya “Kalau saya naikkan harga, cukup buat belanja lagi?” Tampilan meminta satuan dan jumlah yang sudah dibeli jika belum jelas. FastAPI menghitung pilihan dari catatan yang disahkan. Asisten menguraikan risiko dan menawarkan rancangan. Pemilik boleh menolak. Ketika pemilik kembali, ia bisa memeriksa perkiraan, memperbaiki hasil dan memilih apa yang boleh diingat.

| Tahap dan issue | Yang dibangun | Bukti untuk melanjutkan |
|---|---|---|
| 1 · CORE-02, CORE-04, CORE-01, CORE-03 | App Router di web/, TypeScript, tampilan ponsel dan desktop, keadaan kosong, login dan kontrak kesalahan | Build statis tanpa rahasia. Bukti interaksi keyboard, navigasi, muat ulang dan kegagalan jaringan pada browser nyata |
| 2 · CORE-05 sampai CORE-07 | FastAPI, OpenAPI, sesi, peran, PostgreSQL dan pekerjaan berjangka | Dua usaha dengan nama cabang sama tetap terpisah. Token kedaluwarsa, pembatalan dan pengiriman ganda tidak mengubah data dua kali |
| 3 · A-01 sampai A-10 | Profil, nota, pemeriksaan satuan, produk, resep, kapasitas dan biaya | A1–A2, M1–M3 dan J2. Data kosong memicu pertanyaan, nol tetap sah. Pemilik mengesahkan harga hasil ekstraksi |
| 4 · B-01 sampai B-10 bersama C-01 sampai C-04 | Asal harga, masa berlaku, hubungan bahan, fungsi hitung deterministik dan tampilan risiko | H1–H6, B1–B2. Konflik bukti terlihat. B-08 menggunakan C-04. Perhitungan dapat diulang tanpa model |
| 5 · C-05 sampai C-10 | Bandingkan harga, volume, pasokan, kas, tagihan dan batas operasi | C1–C2, G1–G2 dan J1. Bedakan kas dari laba. Tunjukkan tanggal pertama kekurangan serta skenario paling buruk yang dipilih |
| 6 · D-01 sampai D-12 | Percakapan dasar, pemilihan alat, bukti, batas biaya, penyusunan rencana dan keputusan | Uji pertanyaan pendek dan lanjutan, penolakan, gangguan penyedia, permintaan lintas usaha dan pembatalan. D1–D2 memerlukan jalur manual yang tetap bekerja |
| 7 · E-01 sampai E-09 | Ingatan berizin, hasil nyata, koreksi dan usulan perubahan asumsi | E1–E2. Bandingkan pengalaman aktif dan nonaktif. Tidak ada penghitungan ganda atau pengambilan data setelah izin dicabut |
| 8 · F-01 sampai F-09 | Integrasi, uji ponsel, biaya, aksesibilitas, uji pengguna, pemulihan dan persiapan demo | Tunjukkan revisi persis, cakupan nyata, jalur gagal dan bukti pemulihan. Cocokkan [ketentuan lomba](../competition/README.md) sebelum menyatakan siap |

Kerjakan UI tiap kelompok dengan contoh realistis dan minta persetujuan sebelum menghubungkan sistem. Tahap berikutnya dapat menyiapkan layar serta bentuk data lebih awal sesuai dependensi. Editor dokumen, grafik terhubung dan ekspor tetap usulan lanjutan. Periksa issue yang sudah ada sebelum membentuk tugas baru.

## Apa yang dimaksud dengan AI yang lebih baik?

| Tujuan | Pembanding dan cara ukur | Tanda perlu diperbaiki |
|---|---|---|
| Lebih cepat dipahami | Bandingkan waktu sampai pemilik dapat menjelaskan pilihannya pada kasus setara, dengan dan tanpa bantuan | Cepat menjawab tetapi salah periode, salah usaha atau pengguna tidak mengerti selisih |
| Lebih sedikit pertanyaan berulang | Hitung permintaan ulang atas data sah yang masih berlaku, dengan izin yang sama | Asisten menanyakan lagi hal yang sudah jelas atau memakai info lama tanpa memeriksa tanggal |
| Pilihan lebih tahan perubahan | Bandingkan kas terendah di seluruh skenario wajib serta jumlah pesanan yang bisa dipenuhi | Keuntungan satu pilihan hanya muncul setelah diam-diam mengubah asumsi atau melanggar batas |
| Saran berguna setelah dicoba | Bandingkan kesalahan absolut perkiraan kas terhadap realisasi pada periode setara. Laporkan jumlah data lengkap, tertunda dan dibatalkan | Menganggap rencana disetujui pasti berhasil atau mengabaikan hasil yang mengecewakan |
| Biaya dapat dikendalikan | Catat waktu respons, jumlah panggilan alat, token dan biaya per keputusan yang selesai, serta kegagalan terpisah | Pemanggilan berulang tidak memperbaiki bukti, atau jawaban sederhana memerlukan data privat |

**Contoh keputusan yang dapat diuji.** Pada 100 porsi, menaikkan harga Rp500 memberi selisih kas Rp50.000 terhadap harga lama. Pada 90 porsi dengan bahan untuk 100, uang akhir Rp1.145.000. Ini kekurangan Rp85.000 dari cadangan. Jangan menjanjikan tambahan laba atau mengklaim perubahan harga menyebabkan penurunan pembeli. Uji juga kondisi ketika pilihan terbaik ialah menunda tindakan.

## Dari koreksi pemilik ke saran berikutnya

1. Simpan perkiraan Rp1.250.000 untuk opsi yang dipilih dan versi masukan pada waktu keputusan. Pertahankan catatan rencana walau asumsi pengguna kemudian berubah.
2. Ketika pemilik mengonfirmasi Rp1.220.000, laporkan selisih −Rp30.000. Bila diperbaiki menjadi Rp1.240.000, ganti kontribusi lama. Selisih efektif menjadi −Rp10.000.
3. Tanyakan apakah pemilik ingin mengingat bahwa pembelian sering dilakukan di muka. Jika setuju, tampilkan sumber dan masa berlaku. Pada percakapan berikutnya, tawarkan pilihan membandingkan jumlah dibeli dengan jumlah terjual. Jangan menyalin harga lama sebagai harga hari ini.
4. Ketika izin dicabut, ulangi pertanyaan dengan sesi baru dan cache lama. Pastikan preferensi tidak muncul. Jangan memindahkannya ke cabang lain atau menjadikannya aturan semua usaha.
5. Bandingkan versi asisten lama dan kandidat dengan [kasus evaluasi](../testing/AGENT-EVALUATION.md) identik. Perbaiki aturan, contoh, sumber atau alat sesuai jenis kegagalan. Pelatihan ulang membutuhkan keputusan terpisah dan tidak terjadi otomatis dari data pelanggan.

## Urutan verifikasi dan rilis

Ikuti [matriks per issue](../testing/keterlacakan.md) dan [uji penerimaan](../testing/penerimaan.md). Gunakan [panduan operasi](../operations/runbook.md) untuk rilis. Setelah tenggat [kompetisi](../competition/README.md), pemulihan hanya boleh memakai versi beku yang sama.

- **Di komputer pengembang.** Uji fixture dan penilai lokal tanpa internet atau kunci model. Uji React dengan komponen terisolasi, FastAPI dengan kontrak dan data milik pengujian, lalu PostgreSQL dengan beberapa peran.
- **Di PR.** Periksa instalasi terkunci, tipe, ekspor statis, tes negatif, hitungan dan isolasi data. Cocokkan status aktual setiap pemeriksaan. Pemeriksaan keluaran HTML saja belum memverifikasi alur pengguna.
- **Di lingkungan uji.** Sambungkan web ke FastAPI melalui HTTPS dengan konfigurasi khusus uji. Gunakan browser sesungguhnya. Ukur percakapan panjang. Uji model nyata hanya dengan izin biaya, kuota terbatas dan data sintetis. Jangan memberikan kunci model ke preview publik.
- **Sebelum rilis.** Uji pengembalian versi aplikasi, migrasi, pemulihan basis data dan penonaktifan penyedia. Verifikasi login, kalkulasi, persetujuan tunggal, pembatalan dan pencabutan memori. Publikasi memerlukan persetujuan pemilik.
- **Setelah rilis.** Pantau kesalahan menurut versi, waktu respons dan biaya tanpa menyimpan percakapan pengguna. Hentikan saran otomatis dan pertahankan jalur manual jika ditemukan pelanggaran izin atau selisih angka yang tidak dapat dijelaskan.
