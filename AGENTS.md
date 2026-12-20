# Panduan kerja ARSA

Empat anggota tim dan semua agen, termasuk Codex, Claude Code, Antigravity dan Gemini CLI, memakai panduan ini. Muat secara eksplisit bila alat tidak membacanya otomatis. Gunakan bahasa Indonesia untuk dokumentasi, diskusi, laporan, dan alasan keputusan. Identitas tugas fondasi ialah `ARSA-FND-01`.

## Inisialisasi sesi dan verifikasi

1. Periksa root, branch, SHA, status Git, remote, issue dan PR terkait. Baca README, dokumen aktif di docs, pembagian tanggung jawab terkait dan [panduan kualitas](docs/testing/README.md). Di direktori keputusan hanya baca panduan prosedur. Jangan mengindeks entri jurnal. Laporkan konflik sebelum memilih interpretasi.
2. Baca issue lengkap. Petakan kriteria ke BRD atau PRD, dependensi nyata, kontrak, risiko, [gate A–F](docs/testing/QUALITY-GATES.md), fixture dan alat yang tersedia. Catat keputusan, kegagalan serta hasil secara bertahap di jurnal sesi. Jangan mulai implementasi sebelum skenario tersedia.
3. Kerjakan UI per grup fitur lebih dulu dengan fixture terisolasi. Tunggu persetujuan UI sebelum sistem terkait. Gunakan kode produksi dan bahasa pemilik UMKM. Pisahkan kalkulasi deterministik dari model. Hanya manusia yang menyetujui efek eksternal.
4. Jalankan `python3 scripts/quality.py quick` dan pemeriksaan sesuai perubahan. Uji UI dengan browser nyata, integrasi dengan implementasi nyata dan agen dengan [skenario terukur](docs/testing/AGENT-EVALUATION.md). Tambahkan regresi setiap kali bug dapat direproduksi. Ulangi pemeriksaan yang terdampak setelah revisi.
5. Gunakan satu issue, satu branch dan satu PR. Laporkan hasil aktual, SHA, kondisi working tree, keterbatasan, tugas tersisa dan bukti yang disanitasi. Tutup sesi dengan entri baru. Jangan merge tanpa persetujuan peninjau.

## Temukan konteks secukupnya

Mulai dari kebutuhan [pemilik UMKM](docs/BRD.md) dan [kriteria produk](docs/PRD.md). Untuk perhitungan baca [aturan produk](docs/PLD.md), untuk integrasi baca [spesifikasi teknis](docs/TSD.md), untuk antarmuka baca [sistem desain](docs/ui/DSD.md). Periksa [status kompetisi](docs/competition/README.md) sebelum menyebut syarat resmi.

## Ambil tugas

1. Buka satu issue untuk setiap pekerjaan. Cantumkan hasil bagi pengguna, kriteria yang bisa diuji dan batas lingkup. Pilih penanggung jawab dan peninjau berbeda dari empat anggota sesuai kapasitas. Peran dapat berganti tiap tugas. Manusia pemilik tugas bertanggung jawab atas agen yang dipakai.
2. Periksa pekerjaan aktif, perubahan lokal, kontrak, migrasi, data dan risiko regresi. Koordinasikan file yang tumpang tindih sebelum mengedit. Jangan menimpa atau menghapus pekerjaan anggota lain.
3. Urutkan dependensi dan pecah bagian yang dapat diuji. Minta klarifikasi untuk ambiguitas yang mengubah hasil, izin atau biaya. Usulkan issue terpisah untuk tambahan lingkup.
4. Pilih perubahan terkecil yang memenuhi kriteria. Gunakan kemampuan standar dulu. Evaluasi dokumentasi resmi, kompatibilitas, biaya dan deployment sebelum menambah dependensi. Hindari templat AI generik dan penyalinan repo produk lain.
5. Baca [tanggung jawab aplikasi](docs/architecture/arsip/tanggung-jawab.md) jika mengubah perilaku agen produk. Gunakan branch terpisah untuk setiap issue. Catat informasi substantif sejak muncul sesuai [prosedur jurnal](docs/decisions/README.md).

## Production-First untuk semua issue

Sebelum implementasi, isi [formulir issue](.github/ISSUE_TEMPLATE/pekerjaan.yml) dengan fixture atau skenario yang bisa diulang, input dan hasil yang diharapkan. Aturan ini berlaku untuk semua grup, termasuk bug, dokumentasi dan issue yang dibuat lewat CLI atau API. Lengkapi issue lama yang belum memiliki skenario sebelum mengerjakannya. Gunakan [panduan pengujian](docs/testing/README.md) untuk memilih kasus dan bukti.

Mulai setiap grup fitur dari UI dengan kontrak data dan adapter tiruan yang terisolasi. Tampilkan alur akhir bagi pemilik UMKM. Catat persetujuan UI sebelum membangun sistem dan menghubungkan implementasi nyata. Pertahankan UI yang disetujui saat integrasi. Jelaskan alasan perubahan dan minta persetujuan ulang jika alur berubah.

Tulis kode aplikasi dengan standar produksi sejak awal, termasuk saat memakai fixture. Gunakan bahasa pemilik usaha. Larang tombol uji API, pembuat data mock, panel debug, label penguji, placeholder pengembangan, Lorem ipsum, istilah fitur internal, detail teknis internal, tombol palsu dan interaksi tanpa tujuan. Jangan sajikan jawaban AI yang ditulis sebelumnya sebagai hasil nyata.

Pisahkan fixture, adapter tiruan dan alat uji per modul di luar kode bisnis. Build produksi harus bebas dari endpoint mock, kontrol pengujian dan data sintetis yang menyamar sebagai data pengguna. Jangan mengisi akun produksi dengan fixture atau beralih otomatis ke provider tiruan.

## Kebijakan perubahan

BRD menjadi acuan bisnis. Perubahan kebutuhan yang sudah diimplementasikan memerlukan persetujuan ketua. PRD, TSD, PLD dan DSD boleh berkembang selama tetap sesuai BRD. Jangan mengubah kriteria penerimaan untuk menutupi kegagalan implementasi.

Fokuskan agen pengembangan pada hasil issue aktif. Baca [peta dependensi](docs/development/urutan-issue.md), lalu periksa isi dan status GitHub terbaru. Sebelum membuat sub-issue, cari issue terbuka dan tertutup, sub-issue, serta PR terkait berdasarkan tujuan, gejala, modul dan kriteria. Jika sudah tercakup, tautkan nomor yang ada dan hindari duplikasi. Jika hanya tambahan kecil satu tujuan, perbarui checklist dan skenario pada issue aktif. Untuk pekerjaan mandiri yang belum tercakup, hubungkan issue baru ke induk, sertakan dependensi dan hasil terukur. Jangan mengerjakan lingkup issue berikutnya tanpa penugasan.

Catat keputusan lintas modul beserta alasan, alternatif, dampak dan status pada [daftar keputusan tim](docs/development/keputusan.csv) dari bukti kerja yang boleh dibaca. Gunakan TSD untuk rancangan sistem. Arsip keputusan yang sudah diterima tetap dapat dirujuk. Tidak perlu membuat ADR baru untuk setiap pekerjaan.

## Batas akses

Agen hanya boleh membuat file jurnal baru dan menambahkan entri baru pada file sesinya. Dilarang membaca, mencari, mengambil ulang, merangkum ulang, mengubah atau menghapus isi Project Decision Journal, termasuk melalui riwayat Git, alat lain dan agen peninjau. Kecualikan entri jurnal dari pencarian, indeks, konteks, prompt, embedding, RAG dan memori. Hanya panduan `docs/decisions/README.md` yang boleh dibaca agen dalam direktori tersebut. Aturan perilaku ini tidak membatasi akses teknis ke repositori publik.

Program memvalidasi hak akses dan menghitung angka. AI memilih tindakan melalui alat terdaftar. Minta persetujuan manusia sebelum efek eksternal. Jangan kirim data asli UMKM atau rahasia ke model, tes atau log.

## Serahkan untuk review

1. Jalankan [pemeriksaan sesuai risiko](docs/testing/README.md), termasuk regresi. Kaitkan setiap kriteria ke perubahan, hasil, dan bukti untuk revisi yang diuji. Tandai yang belum dijalankan `NOT TESTED`.
2. Perbarui dokumen yang terdampak. Sebelum commit, catat keputusan akhir dan bukti. Gunakan entri baru pada file sesi. Laporkan jika pencatatan gagal.
3. Buat commit terfokus dengan ID tugas dan ringkasan perubahan. Setiap issue wajib memiliki tepat satu pull request (PR). Gunakan [template PR](.github/pull_request_template.md) dan [alur tim](docs/development/README.md). Perbarui PR yang sama untuk revisi. Cantumkan `Closes #nomor-issue` dengan nomor aktual. Dapatkan persetujuan peninjau sebelum merge. Jangan push langsung ke `main`. Peninjau memeriksa diff, tes dan risiko tersisa. Issue khusus UI dapat selesai dengan bukti fixture dan persetujuan UI. Fitur lengkap memerlukan integrasi nyata yang berhasil dan semua kriteria terkait terbukti.
