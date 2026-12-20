# Alur empat anggota

Gunakan [panduan agen](../../AGENTS.md) saat mengambil tugas. Anggota yang tersedia dapat menangani bagian mana pun. Satu orang memegang hasil tugas, orang lain meninjau. Dua lainnya dapat mengambil tugas independen atau membantu validasi. Tim meminta peninjauan manusia sebelum menggabungkan PR. GitHub mewajibkan PR ke main. Pemeriksaan akses meloloskan penulis dengan hak tulis dan meminta persetujuan pemilik atas revisi terbaru untuk penulis luar. Itu belum membuktikan mutu perubahan.

## Dari issue sampai bukti

Cari nomor tugas di [matriks bukti](../testing/keterlacakan.md) lalu cocokkan prasyarat di [urutan issue](urutan-issue.md).

1. Tulis ID, masalah pengguna, contoh input dan hasil yang diharapkan, batas lingkup, dependensi, pemilik dan area perubahan. Tandai **perlu klarifikasi** jika bukti atau izin kurang.
2. Pindahkan ke **siap** setelah kriteria dapat diuji dan [fixture atau skenario](../testing/README.md) tersedia. Saat mulai, tandai **dikerjakan** dan umumkan perubahan pada kontrak bersama. Jika terblokir, catat penyebab dan siapa yang bisa menyelesaikannya.
3. Ajukan **review** dengan satu baris untuk setiap kriteria. Cantumkan ID kriteria, file atau modul, perintah atau langkah uji, hasil, revisi yang diuji, dan risiko tersisa. Jangan salin isi jurnal. Jika SHA berubah, perbarui bukti yang terdampak.
4. Peninjau memeriksa kasus gagal, dampak lintas modul, tes yang dihapus atau dilemahkan, dan regresi. Kembalikan ke pemilik jika ada celah. Tandai **selesai** sesudah review dan semua bukti wajib tersedia.

## Keputusan terbuka

| Keputusan | Pihak yang perlu menyetujui | Bukti yang dibutuhkan |
|---|---|---|
| Bukti pemenuhan syarat dan akses ruang demo | Ketua dan tim produk | [Guidebook resmi](../competition/README.md) serta pemetaan fitur |
| Penyedia model, kapasitas hosting dan anggaran | Tim dan pemilik anggaran | [Evaluasi kandidat](../references/stack.md), biaya, lokasi data dan batas kuota |
| Data nyata, batas risiko dan tolok ukur manfaat | Pemilik produk bersama pengguna | Izin, contoh transaksi terverifikasi dan uji pemahaman |

## Tim dan kompetensi

Ivano mengatur prioritas, memeriksa dampak lintas modul, meninjau hasil dan mengoordinasikan refactoring. Rangga, Alfatih dan Choirbas mengerjakan pengembangan. Nama di sini adalah nama tim, bukan pemberian hak GitHub atau akun aplikasi. Pembagian berikut adalah latihan untuk menyamakan pemahaman. Pemilik tugas aktual mengikuti penugasan pada issue.

| Anggota | Usulan tanggung jawab awal | Bukti kesiapan dan serah terima |
|---|---|---|
| Ivano | Manajemen proyek, review, perapian kode dan keputusan rilis | Petakan kriteria, cek dependensi dan regresi. Bila menulis perubahan, minta anggota lain meninjau |
| Rangga | Pengalaman pemilik usaha, formulir, tampilan ponsel dan desktop | Peragakan alur dari data kosong sampai keputusan, termasuk keyboard, layar sempit dan pemulihan draf |
| Alfatih | Kontrak, simulasi dan penyimpanan | Cocokkan hitungan manual, uji transaksi paralel, penolakan lintas usaha dan koreksi hasil |
| Choirbas | Bukti harga, alat agen dan skenario kegagalan | Tunjukkan sumber, bukti kedaluwarsa, batas alat, pembatalan dan jalur manual ketika layanan tidak tersedia |

Peran dapat ditukar. Jangan mengartikan tabel sebagai penilaian tingkat kemampuan seseorang. Untuk serah terima, sertakan tujuan, hasil terakhir, keputusan yang memengaruhi pekerjaan berikutnya, risiko yang tersisa dan tautan bukti.

## Memilih pekerjaan berikutnya

Buka [urutan lengkap 67 issue](urutan-issue.md), lalu konfirmasi kembali dependensi pada [daftar GitHub](https://github.com/IvanoWisnuBudiLaras/ARSA/issues). Nomor issue menunjukkan waktu pembuatan. Sebagai contoh, CORE-01 memerlukan rancangan CORE-02. UI masuk dapat disiapkan bersamaan. Layar dengan data contoh tidak perlu menunggu seluruh layanan tersedia.

1. Samakan pola navigasi, kontrak minimal, kegagalan umum dan data uji. Lanjutkan kerangka Next.js pada issue #4, hubungkan FastAPI dan uji ekspor statis. Ikuti [roadmap AI dan produk](roadmap.md).
2. Untuk tiap kelompok A–E buat UI pengguna akhir dengan data uji, minta persetujuan, lalu sambungkan sistem melalui kontrak. Bila dua modul saling menunggu, tetapkan bentuk input dan keluaran terlebih dahulu. Jangan mengklaim integrasi selesai dengan adapter tiruan.
3. Contoh lintas kelompok ialah penilaian risiko B-08 yang membutuhkan hitungan C-04. Skenario harga B dapat didesain dari fixture sementara pengujian sistemnya menunggu rumus. Pengujian akhir tetap memakai implementasi yang sama dengan simulasi C.
4. Kelompok F memeriksa pengalaman di perangkat, ketepatan angka, perilaku agen, integrasi, performa, izin data, rilis dan demonstrasi. Pekerjaan persiapan boleh lebih awal. Tunjukkan bukti nyata sebelum menutupnya.

## Ketika menemukan pekerjaan tambahan

| Situasi | Tindakan | Contoh |
|---|---|---|
| Masih satu hasil, kecil dan dapat diuji bersama | Tambahkan checklist, alasan perubahan dan kasus uji dalam issue yang sama | Teks pemulihan untuk satuan kosong di formulir bahan |
| Sudah dicakup issue lain | Tautkan issue, jelaskan ketergantungan, hindari implementasi ganda | Jangan membangun mesin hitung baru di layar perbandingan. Lihat C-04 #33 |
| Mandiri dan belum tercakup | Cari istilah pengguna, nama modul, gejala dan ID kriteria di issue terbuka, tertutup, sub-issue dan PR. Setelah dipastikan baru, buat sub-issue atau issue yang menyebut induk | Kebutuhan cetak khusus yang memerlukan persetujuan dan tes sendiri |
| Perubahan mengubah izin, biaya atau makna angka | Catat alternatif dan minta keputusan pemilik. Lanjutkan bagian yang tidak bergantung pada keputusan tersebut | Mengganti stok yang dibeli dengan stok terjual sebagai dasar pengeluaran |

Untuk sub-issue yang diimplementasikan terpisah gunakan PR sendiri. Tambahkan hubungan dua arah dan bedakan apakah menghalangi mulai atau hanya integrasi. Jangan otomatis membuka kembali issue tertutup jika masalah baru belum direproduksi.

## Melacak keputusan

[Daftar CSV](keputusan.csv) dapat dibuka sebagai lembar kerja. Gunakan ID tetap, tanggal, status, anggota yang tercatat, masalah, hasil, alasan, alternatif, dampak, nomor issue dan URL bukti. Nilai proposed berarti menunggu tinjauan, accepted berarti hasil tersebut sudah diterima, rejected berarti ditolak, superseded berarti ada pengganti. Bila keputusan berubah, tambahkan baris baru yang merujuk ID lama. Jangan mengubah status berdasarkan dugaan atau membaca jurnal untuk mengisi CSV.

Sebelum memasukkan teks dari luar, tulis ringkasan aman dan cegah formula spreadsheet. Jangan memasukkan token, alamat pribadi, nomor identitas atau data usaha. Daftar keputusan berbeda dari [jurnal sesi](../decisions/README.md) yang hanya boleh ditambahi oleh agen.
