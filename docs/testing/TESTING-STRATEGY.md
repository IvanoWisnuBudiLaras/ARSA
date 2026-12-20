# Strategi pengujian per risiko

Gunakan [gate kualitas](QUALITY-GATES.md) untuk memilih bukti. Fondasi menjalankan pemeriksaan Git, dokumen, workflow, rahasia, sintaks alat, data acuan dan uji runner. Seluruh pemeriksaan produk di bawah menunggu komponen masing-masing.

## Aktivasi pada PR pertama setiap komponen

Runner memeriksa berkas Git terlacak dan berkas baru yang tidak diabaikan. Direktori tingkat atas scripts, tests, docs dan .github dikecualikan dari deteksi kode aplikasi. Sesuaikan deteksi pada PR yang memperkenalkan tata letak atau bahasa lain. Manifest alat di root juga bisa mengaktifkan gate aplikasi. Periksa pemetaan sebelum menambah manifest khusus tooling.

Pasang skrip Bash di `scripts/quality/<mode>.sh` hanya untuk komponen yang benar-benar tersedia. Skrip dijalankan dari root dengan `bash -euo pipefail`. Skrip yang tersedia selalu dijalankan untuk modenya. Komponen terdeteksi tanpa skrip wajib menghasilkan FAIL. Setiap skrip harus menjalankan pemeriksaan aktual, menolak suite kosong, menjaga status gagal dan membersihkan layanan lewat trap. Peninjau memeriksa assertion dan isi skrip. Exit 0 sendiri tidak membuktikan mutu pemeriksaan.

| Pemicu | Tanggung jawab skrip |
|---|---|
| package.json, TS, TSX atau JS | frontend memasang dependensi dari lockfile secara frozen, memeriksa format, lint, tipe, impor, kode tidak terpakai, audit paket serta build klien. e2e menjalankan interaksi browser aplikasi yang tersedia |
| pyproject.toml, requirements.txt atau Python | backend melakukan instalasi terkunci, validasi sintaks, format, lint, tipe, impor, audit dan startup |
| Salah satu sisi aplikasi | unit menguji logika yang ada, contract membuktikan skema bersama dan production memeriksa artefak produksi yang dibangun |
| Kedua sisi atau tests/integration | integration menyalakan layanan lokal dan database sementara, menunggu kesiapan lalu menguji kontrak nyata |
| Direktori agent atau agents pada sumber, atau tests/agent | agent menjalankan evaluasi runtime deterministik tanpa kredensial model |
| Rilis atau pemicu manual verifikasi rilis | release memeriksa konfigurasi, migrasi, kesehatan dan smoke test terhadap target yang disetujui. Tanpa target, hentikan verifikasi |

CI menjalankan full tanpa filter path. Kunci cache mengikuti skrip alat Go. Saat stack disepakati, tetapkan versi runtime di CI dan cache berdasarkan lockfile. Simpan hanya bukti gagal yang sudah disanitasi di `artifacts/quality/public/`. Workflow mengunggah direktori itu selama tujuh hari bila tersedia. Jangan mengunggah profil, cookie, token, trace mentah atau kredensial. Uji provider berbayar memerlukan persetujuan dan lingkungan terpisah.

## Lapisan 01–04 · Dasar dan data

1. **Kebutuhan.** Tautkan tujuan BRD dan kriteria PRD ke issue, modul, tes dan PR. Pastikan dependensi nyata dan kasus gagal dapat direproduksi.
2. **Sumber.** Gunakan alat stack yang dipilih sekali per paket. Untuk Next.js jalankan pemeriksaan TypeScript, Vitest dan build ekspor statis. Aktifkan Prettier serta ESLint sesuai konfigurasi proyek. Untuk Python pertimbangkan Ruff, Pyright dan Pytest. Tolak lockfile yang tidak sesuai manifest. Uji instalasi bersih.
3. **Arsitektur.** Modul profil, risiko, simulasi, agen dan memori memiliki antarmuka publik sendiri. Tolak siklus impor, akses tabel privat modul lain, rumus duplikat di UI, dan impor SDK di domain. Pisahkan penyimpanan serta adapter dari logika bisnis. Core hanya untuk kebutuhan lintas modul. Tambahkan aturan impor pada linter saat struktur nyata ada.
4. **Fixture.** Gunakan [warung satu minggu](../../tests/fixtures/shared/warung.json) dan [kasus agen](../../tests/fixtures/agent/kasus.json). Harga dan biaya per porsi dalam IDR. Volume pembelian mengikuti penjualan tunai, tanpa piutang. Buat variasi pada salinan per tes. Pertahankan tanggal, satuan, pemasok dan relasi produk. Uji data kosong, negatif, ekstrem dan gagal. Tanpa data pribadi atau usaha asli tanpa izin. Pisahkan fixture, mock dan harness per modul dari bundle dan seed produksi.

## Lapisan 05–07 · Pengguna dan angka

5. **UI.** Dengan browser nyata, periksa 360, 390, 768, 1280 dan 1440 px serta 320 px sesuai DSD. Uji hierarki, keterbacaan, kepadatan, kontras, overflow, clipping, teks panjang, fokus setelah dialog, navigasi keyboard, isian salah dan aksi ganda. Periksa memuat, kosong, gagal, berhasil, nonaktif dan pemulihan. Rekam interaksi, gunakan Playwright dan axe-core bila tersedia, lalu tinjau dengan bahasa pemilik UMKM.
6. **Fungsi.** Uji A untuk onboarding, profil, impor, ekstraksi, normalisasi, validasi dan relasi. Uji B untuk pengumpulan, deduplikasi, klasifikasi, kredibilitas, relevansi, dampak, pemantauan dan peringatan. Uji C untuk harga, biaya, penjualan, pasokan, kas, utang dan perbandingan. Uji D untuk rencana, pemilihan serta eksekusi alat, strategi, izin, riwayat dan pemulihan. Uji E untuk penyimpanan, pengambilan, koreksi, preferensi, evaluasi dan isolasi memori.
7. **Keuangan.** Gunakan ekspektasi manual [PLD](../PLD.md) terpisah dari implementasi. Cek saldo awal ditambah penerimaan dikurangi pengeluaran, margin, sensitivitas harga dan volume, konversi kg ke gram serta biaya ganda. Gunakan integer atau Decimal, uji ±0,5 menjauh dari nol saat pembulatan akhir, nilai besar, input negatif, data hilang dan pembagi nol. Izinkan defisit. Untuk ketahanan kas dan utang periksa saldo tiap tanggal, termasuk hari negatif sebelum penerimaan. Tambahkan uji properti ketika kombinasi banyak, misalnya biaya meningkat tidak menaikkan kas pada volume tetap. Selisih tak terjelaskan menahan rilis.

## Lapisan 08–12 · Batas sistem dan kendali

8. **API.** Gunakan OpenAPI FastAPI atau skema bersama yang sama untuk mock dan implementasi. Uji request, respons, galat, kolom wajib dan opsional, tipe, pagination, timeout, otorisasi dan kode status sesuai TSD. Kirim ulang kunci sama dengan isi sama dan berbeda. Laporkan perubahan tidak kompatibel sebelum merge.
9. **Database.** Migrasikan database uji kosong dan versi sebelumnya. Periksa skema, foreign key, keunikan, isolasi, query, konkurensi, rollback transaksi gagal dan restart. Pilih indeks dari rencana query. Jalankan PostgreSQL uji dengan peran aplikasi terbatas dan periksa isolasi setelah koneksi dipakai ulang. Jangan hubungkan tes ke produksi.
10. **Integrasi.** Telusuri versi profil, risiko bahan, simulasi, alternatif agen, persetujuan atau penolakan, hasil dan pembaruan memori berizin. Periksa ID usaha dan periode konsisten pada setiap batas. Putuskan satu layanan dan pastikan tidak ada efek ganda.
11. **Agen.** Gunakan [protokol evaluasi](AGENT-EVALUATION.md) dan pisahkan bukti alat tiruan dari hasil model nyata.
12. **Kendali manusia.** Uji setuju, tolak, batal, izin kedaluwarsa, perubahan parameter, klik bersamaan, alat asing, argumen salah dan akses lintas usaha. Program menolak efek eksternal tanpa izin sah. Jangan melakukan transaksi nyata saat pengujian.

## Lapisan 13–17 · Rilis

13. **E2E.** Daftar, masuk, isi atau impor data, periksa profil, buka risiko dan detailnya, simulasikan, minta strategi, tinjau rencana, setujui atau tolak, lihat hasil, lalu koreksi memori. Gunakan browser dari awal sampai akhir. Periksa API dan persistensi setelah muat ulang. Simpan bukti kegagalan dan tautan preview bila aman.
14. **Integritas produksi.** Jalankan build produksi dengan akun baru. Pastikan tidak ada route uji, fixture, fallback mock, bypass autentikasi, secret, debug, tombol palsu, placeholder, label internal atau jawaban AI statis. Hilangkan konfigurasi wajib di lingkungan terisolasi dan pastikan startup gagal aman. Periksa perilaku aktual karena pencarian teks saja dapat menghasilkan alarm palsu.
15. **Keamanan.** Periksa sesi, peran, tenant, CSRF, rate limit, tipe dan ukuran unggahan, kueri berparameter, escaping XSS, argumen alat, instruksi berbahaya dari sumber luar, kerentanan dependensi dan Gitleaks. Gunakan dua usaha sintetis berbeda.
16. **Performa.** Catat perangkat, versi, beban, kondisi cache dan jumlah pengulangan. Bandingkan waktu muat, API, kueri, impor, simulasi, monitoring, model, token, panggilan alat, CPU, memori dan ukuran bundle dalam kondisi sama. Sepakati batas sesudah ada baseline dan target hosting.
17. **Deployment.** Instal bersih, bangun sekali, validasi lingkungan, uji migrasi dan pemulihan di staging. Periksa startup, health dan satu perjalanan aman. Promosikan artefak yang sama setelah persetujuan. Periksa layanan yang berjalan. Bila gagal, hentikan promosi, pulihkan versi dan data sesuai latihan, lalu verifikasi ulang.
