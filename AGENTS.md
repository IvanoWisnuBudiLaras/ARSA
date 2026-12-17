# Panduan kerja ARSA

Empat anggota tim dan semua agen, termasuk Codex, Claude Code, Antigravity dan Gemini CLI, memakai panduan ini. Muat secara eksplisit bila alat tidak membacanya otomatis. Gunakan bahasa Indonesia untuk dokumentasi, diskusi, laporan, dan alasan keputusan. Identitas tugas fondasi ialah `ARSA-FND-01`.

## Inisialisasi sesi dan verifikasi

1. Periksa root, branch, SHA, status Git, remote, issue dan PR terkait. Baca README, dokumen aktif di docs, ADR terkait dan [panduan kualitas](docs/testing/README.md). Di direktori keputusan hanya baca panduan prosedur. Jangan mengindeks entri jurnal. Laporkan konflik sebelum memilih interpretasi.
2. Baca issue lengkap. Petakan kriteria ke BRD atau PRD, dependensi nyata, kontrak, risiko, [gate A–F](docs/testing/QUALITY-GATES.md), fixture dan alat yang tersedia. Catat keputusan, kegagalan serta hasil secara bertahap di jurnal sesi. Jangan mulai implementasi sebelum skenario tersedia.
3. Kerjakan UI per grup fitur lebih dulu dengan fixture terisolasi. Tunggu persetujuan UI sebelum sistem terkait. Gunakan kode produksi dan bahasa pemilik UMKM. Pisahkan kalkulasi deterministik dari model. Hanya manusia yang menyetujui efek eksternal.
4. Jalankan `python3 scripts/quality.py quick` dan pemeriksaan sesuai perubahan. Uji UI dengan browser nyata, integrasi dengan implementasi nyata dan agen dengan [skenario terukur](docs/testing/AGENT-EVALUATION.md). Tambahkan regresi setiap kali bug dapat direproduksi. Ulangi pemeriksaan yang terdampak setelah revisi.
5. Gunakan satu issue, satu branch dan satu PR. Laporkan hasil aktual, SHA, kondisi working tree, keterbatasan, tugas tersisa dan bukti yang disanitasi. Tutup sesi dengan entri baru. Jangan merge tanpa persetujuan peninjau.

## Temukan konteks secukupnya

Mulai dari kebutuhan [pemilik UMKM](docs/BRD.md) dan [kriteria produk](docs/PRD.md). Untuk perhitungan baca [aturan produk](docs/PLD.md), untuk integrasi baca [spesifikasi teknis](docs/TSD.md), untuk antarmuka baca [sistem desain](docs/ui/DSD.md). Periksa [status kompetisi](docs/competition/README.md) sebelum menyebut syarat resmi.

## Ambil tugas

1. Cantumkan ID issue atau tugas, hasil bagi pengguna, kriteria yang bisa diuji dan batas lingkup. Pilih penanggung jawab dan peninjau berbeda dari empat anggota sesuai kapasitas. Peran dapat berganti tiap tugas. Manusia pemilik tugas bertanggung jawab atas agen yang dipakai.
2. Periksa pekerjaan aktif, perubahan lokal, kontrak, migrasi, data dan risiko regresi. Koordinasikan file yang tumpang tindih sebelum mengedit. Jangan menimpa atau menghapus pekerjaan anggota lain.
3. Urutkan dependensi dan pecah bagian yang dapat diuji. Minta klarifikasi untuk ambiguitas yang mengubah hasil, izin atau biaya. Usulkan issue terpisah untuk tambahan lingkup.
4. Pilih perubahan terkecil yang memenuhi kriteria. Gunakan kemampuan standar dulu. Evaluasi dokumentasi resmi, kompatibilitas, biaya dan deployment sebelum menambah dependensi. Hindari templat AI generik dan penyalinan repo produk lain.
5. Baca ADR yang relevan di `docs/architecture/adr/`, mulai dari [batas agen](docs/architecture/adr/0001-batas-agen.md). Gunakan branch terpisah per tugas. Catat informasi substantif sejak muncul sesuai [prosedur jurnal](docs/decisions/README.md).

## Kebijakan perubahan

BRD menjadi acuan bisnis. Perubahan kebutuhan yang sudah diimplementasikan memerlukan persetujuan ketua. PRD, TSD, PLD dan DSD boleh berkembang selama tetap sesuai BRD. Jangan mengubah kriteria penerimaan untuk menutupi kegagalan implementasi.

Buat ADR untuk setiap perubahan arsitektur signifikan. Cantumkan konteks, keputusan, alternatif, alasan, konsekuensi dan status. Jika keputusan berubah, buat ADR pengganti yang merujuk ADR terdahulu. Pertahankan isi ADR yang telah diterima.

## Batas akses

Agen hanya boleh membuat file jurnal baru dan menambahkan entri baru pada file sesinya. Dilarang membaca, mencari, mengambil ulang, merangkum ulang, mengubah atau menghapus isi Project Decision Journal, termasuk melalui riwayat Git, alat lain dan agen peninjau. Kecualikan entri jurnal dari pencarian, indeks, konteks, prompt, embedding, RAG dan memori. Hanya panduan `docs/decisions/README.md` yang boleh dibaca agen dalam direktori tersebut. Aturan perilaku ini tidak membatasi akses teknis ke repositori publik.

Program memvalidasi hak akses dan menghitung angka. AI memilih tindakan melalui alat terdaftar. Minta persetujuan manusia sebelum efek eksternal. Jangan kirim data asli UMKM atau rahasia ke model, tes atau log.

## Serahkan untuk review

1. Jalankan [pemeriksaan sesuai risiko](docs/testing/README.md), termasuk regresi. Kaitkan setiap kriteria ke perubahan, hasil, dan bukti untuk revisi yang diuji. Tandai yang belum dijalankan `NOT TESTED`.
2. Perbarui dokumen yang terdampak. Sebelum commit, catat keputusan akhir dan bukti. Gunakan entri baru pada file sesi. Laporkan jika pencatatan gagal.
3. Buat commit terfokus dengan ID tugas dan ringkasan perubahan. Ajukan pull request (PR) sesuai [alur tim](docs/development/README.md). Setelah publikasi awal yang disetujui ketua, semua perubahan ke `main` melalui review. Peninjau memeriksa diff, tes dan risiko tersisa. Hanya tutup issue setelah semua kriteria terbukti.
