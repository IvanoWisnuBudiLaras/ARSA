# Instalasi, rilis dan pemulihan ARSA

Periksa revisi lebih dahulu. Panduan ini membedakan pemeriksaan fondasi yang tersedia, ekspor web pada [PR CORE-02](https://github.com/IvanoWisnuBudiLaras/ARSA/pull/78) dan prosedur target saat FastAPI tersedia. Belum ada bukti deployment ARSA di Vercel atau server pemilik. Jangan menandai langkah rilis selesai hanya karena dokumen dan CI lulus.

## 1. Mulai dari checkout bersih

Gunakan direktori baru. Untuk memeriksa calon rilis, checkout commit persis yang ditinjau setelah kedua rangkaian kerja tersedia. Catat SHA, sistem operasi, versi alat, waktu dan hasil. Jangan membersihkan pekerjaan anggota lain untuk mendapatkan checkout bersih.

```bash
git clone https://github.com/IvanoWisnuBudiLaras/ARSA.git
cd ARSA
git status --short --branch
git rev-parse HEAD
python3 --version
go version
node --version
npm --version
python3 scripts/quality.py quick
python3 scripts/quality.py full
node --test tests/quality/main-access.test.cjs
```

Python minimal 3.10 untuk runner. Go mengunduh alat versi yang ditentukan skrip. Gunakan versi Node yang didukung dependensi dan hosting, catat versi tepat yang berhasil. Bila gagal, jalankan pemeriksaan penyebab dari [panduan tes](../testing/README.md). Bandingkan hasil lokal dan CI pada SHA sama. Delapan pemeriksaan produk yang belum aktif tidak menjadi bukti produk siap.

**Jika web/package-lock.json sudah tersedia**, jalankan dari akar repo. Gunakan checkout yang juga memuat `tests/fixtures/core-02`. Menyalin hanya folder web menyebabkan tes keputusan gagal membaca businesses.json. Pada revisi fbb7875 dari PR CORE-02, Node.js 26.7.0 dan npm 11.19.0 berhasil menjalankan pemeriksaan tipe, 17 tes dan ekspor tiga halaman lokal. Versi tersebut adalah catatan uji, bukan syarat minimum hosting. Untuk melihat frontend saja gunakan npm run dev di web dan alamat lokal yang dicetak Next.js.

```bash
cd web
npm ci
npm run check
npm test
npm run build
test -f out/index.html
test -f out/risiko.html
test -f out/rencana.html
cd ..
```

Periksa pemuatan langsung setiap rute, tombol kembali, refresh, koneksi lambat dan ketiadaan kunci privat pada hasil ekspor. HTML statis tidak membuktikan JavaScript berjalan atau data tersimpan.

**Backend belum memiliki paket startup pada revisi dokumentasi.** Saat CORE-01 dan CORE-05 siap, tetapkan lokasi paket, lockfile, instruksi membuat lingkungan Python, entrypoint FastAPI, perintah migrasi, rollback dan pemeriksaan kesiapan yang benar-benar diuji. Instal dari lockfile, gunakan peran migrasi untuk skema, jalankan layanan sebagai akun terbatas, lalu buktikan /v1/health/ready, login dan pembacaan ulang profil. Jika langkah belum bisa diulang dari komputer kedua, jangan merilis. Hindari menambahkan instruksi instalasi fiktif ke README.

## 2. Konfigurasi yang diusulkan

Nama di tabel adalah kontrak target. Periksa dengan kode konfigurasi saat layanan ditambahkan. Jangan menyimpan nilai privat di Git, screenshot, URL, laporan, log atau penyedia web statis.

| Nama | Lokasi dan kebutuhan | Perilaku ketika salah |
|---|---|---|
| NEXT_PUBLIC_API_BASE_URL | URL publik API HTTPS termasuk /v1 saat build. Boleh relatif jika satu origin | Gagal validasi konfigurasi untuk rilis. Jangan diam-diam menyasar API produksi dari preview |
| APP_ENV, ALLOWED_ORIGINS | Server. Lingkungan dan daftar origin tepat per lingkungan | Tolak origin tidak dikenal. Jangan gunakan wildcard bersama kredensial |
| DATABASE_URL | Server. PostgreSQL per lingkungan, akun aplikasi tanpa hak migrasi | Readiness gagal. Jangan menulis ke penyimpanan sementara |
| MIGRATION_DATABASE_URL | Hanya proses migrasi yang disetujui | Hentikan migrasi. Jangan berikan ke web, worker atau akun aplikasi |
| SESSION_SECRET, SESSION_TTL_SECONDS | Server. Nilai acak per lingkungan dan batas sesi yang disetujui | Hentikan startup layanan autentikasi. Rotasi terencana mencabut sesi bila perlu |
| AI_ENABLED, AI_PROVIDER, AI_MODEL, AI_API_KEY | Server. Hanya jika model diaktifkan. Pisahkan proyek uji dan produksi | Tanpa konfigurasi aman, jalur manual tersedia. Demo agen belum memenuhi syarat |
| AI_MAX_STEPS, AI_TIMEOUT_SECONDS, AI_BUDGET_LIMIT | Server dan worker. Satuan biaya sesuai provider dan periode kebijakan tercatat | Jangan memulai pekerjaan berbayar tanpa batas yang valid |
| BACKUP_LOCATION | Hanya tugas pencadangan. Lokasi terenkripsi dan terpisah dari host utama | Blokir perubahan data berisiko sampai pemulihan diuji |

Pakai contoh konfigurasi tanpa nilai rahasia. Daftar asal, kunci sesi, database, proyek penyedia dan akun demo harus terpisah antarlingkungan. Jangan membuat provider palsu otomatis bila kunci hilang.

## 3. Urutan rilis ke lingkungan uji

1. Pemilik rilis mencatat SHA, versi skema, sidik artefak, revisi konfigurasi, versi model dan persetujuan. Peninjau memastikan tidak ada catatan pengguna nyata dalam log, build atau tangkapan layar.
2. Periksa kapasitas host, DNS, sertifikat, ruang disk, kuota penyedia dan cadangan yang sudah diuji. Pastikan PostgreSQL tidak dibuka ke internet. Catat versi sebelumnya yang bisa dipulihkan.
3. Uji migrasi kompatibel terhadap salinan sintetis. Pastikan pembaca lama tetap bekerja selama transisi. Ambil cadangan sebelum migrasi aktual. Jangan memakai perintah penghapusan otomatis bila migrasi gagal.
4. Di server pemilik, rilis backend lebih dahulu. Batasi antarmuka layanan di belakang gerbang HTTPS. Uji readiness, origin, autentikasi, isolasi usaha dan operasi tulis-baca. Pastikan proses kembali setelah restart.
5. Pada Vercel, pilih repo ARSA dan root web, instalasi npm ci, build npm run build dan hasil out. Pastikan hasil ekspor diperlakukan sebagai aset statis, rute bersih mengarah ke HTML yang sesuai dan pengalihan tidak menelan rute API. Jika menggunakan satu origin, konfigurasikan proxy di platform, bukan middleware runtime Next.js. Jika lintas origin, buktikan sesi di peramban sasaran.
6. Jalankan [skenario integrasi](../testing/penerimaan.md). Periksa akses dari peramban privat dan perangkat lain. Catat URL, identitas rilis, waktu, penguji dan bukti yang aman dibagikan. Jangan menyalin cookie atau kunci ke bukti.
7. Promosikan artefak yang sama bila konfigurasi publik sama. Jika alamat API ditanam saat build dan berbeda antarlingkungan, buat ulang dari SHA serta lockfile yang sama, catat sidik baru dan ulangi verifikasi terhadap artefak final. Jangan menyatakan dua artefak identik tanpa membandingkannya.
8. Beri akses demo terisolasi. Periksa kembali dari luar jaringan tim. Aktifkan hanya setelah persetujuan manusia. Pastikan video, QR, aplikasi dan repo menyajikan versi yang sama.

## 4. Pemeriksaan setelah rilis

| Pemeriksaan | Lulus bila | Respons saat gagal |
|---|---|---|
| Akses publik | HTTPS valid, tiga halaman dapat dimuat ulang langsung, tanpa akun anggota tim | Tahan promosi. Periksa rute ekspor, DNS, sertifikat dan pembatas akses platform |
| Sesi | Masuk, muat ulang, keluar, buka kembali. Sesi lama ditolak | Periksa origin, aturan cookie, waktu server dan penyimpanan sesi |
| Isolasi | Pengelola Barat tidak bisa membuka Timur walau memiliki tautan | Tutup jalur terkait, audit cakupan dan ulangi pengujian dari akun kedua |
| Keputusan | Langkah profil sampai hasil sesuai angka acuan. Kirim dua kali tetap satu keputusan | Hentikan penulisan terdampak. Cocokkan audit dengan transaksi sebelum mencoba lagi |
| Agen | Ada jejak alat nyata, batas manusia, pembatalan dan jalur manual saat gangguan | Nonaktifkan agen yang tidak aman, pertahankan fungsi manual. Jangan klaim demo agen lulus |
| Pemulihan | Perubahan dapat dibaca sesudah restart. Restore terisolasi tidak menghidupkan izin lama | Tunda perubahan dan perbaiki cadangan atau rekonsiliasi sebelum membuka akses |

## 5. Gangguan dan pengembalian versi

Pemilik insiden mencatat waktu deteksi, cakupan, dampak, keputusan dan penguji pemulihan. Pisahkan gangguan tampilan, backend, data, akses dan model. Pantau tingkat kegagalan per operasi, waktu respons ekor lambat, koneksi, antrean tertua, disk, biaya, jumlah tindakan ganda dan penolakan akses. Tentukan batas setelah uji beban. Satu kebocoran lintas usaha atau keputusan tanpa izin menghentikan jalur terkait.

- **Web gagal sebelum pembekuan.** Alihkan ke artefak sebelumnya yang kompatibel, periksa ketiga URL dan koneksi API. Jangan memulihkan database untuk masalah tampilan.
- **Backend gagal sebelum pembekuan.** Hentikan promosi. Gunakan versi sebelumnya hanya jika skema masih kompatibel. Bila tidak, hentikan penulisan, cocokkan perubahan sejak cadangan dan siapkan perbaikan maju atau pemulihan teruji.
- **Data rusak.** Isolasi sumber. Pulihkan ke database terpisah. Verifikasi jumlah dan hubungan profil, keputusan, hasil, pencabutan izin serta nilai G1 dan C1. Hitung perubahan yang hilang dan waktu henti. Minta persetujuan sebelum memindahkan jalur baca dan tulis. Jangan menimpa salinan terakhir.
- **Kunci terekspos.** Cabut dan rotasi segera, periksa penggunaan, hentikan distribusi artefak bermasalah dan jalankan ulang pemindaian. Menghapus teks dari commit terakhir tidak mencabut kunci.
- **Selama pembekuan lomba.** [Panduan resmi](../competition/README.md) membatasi rilis ulang pada commit yang sama. Pulihkan layanan versi beku atau hentikan jalur tidak aman. Laporkan kendala kepada penyelenggara sebelum tindakan di luar pemeliharaan yang diizinkan. Simpan video cadangan versi beku untuk final.

## 6. Catatan rilis yang harus dilengkapi

Simpan waktu WIB, pelaksana dan reviewer, SHA, versi skema, sidik artefak, URL, status tiap pemeriksaan, lokasi bukti, keterbatasan, waktu cadangan, durasi pemulihan yang terukur dan keputusan lanjut atau batal. Jangan menulis nilai rahasia. Jika tidak ada bukti, isi NOT TESTED dan sebutkan penghalangnya.
