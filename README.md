# ARSA — Asisten Resiliensi dan Strategi Adaptif

ARSA dirancang untuk membantu pemilik usaha memutuskan apa yang bisa dilakukan ketika uang, bahan, tenaga atau waktu tidak cukup. Pemilik dapat memeriksa alasan, membandingkan pilihan dan menolak saran.

**Status proyek per 20 Desember 2026.** Repositori ini menyediakan rancangan, contoh usaha rekaan dan alat pemeriksaan. Belum ada aplikasi yang dapat dipakai untuk masuk, server produksi, database aktif atau akun pengguna yang bisa digunakan untuk login.

Tim memilih Next.js dengan TypeScript untuk web dan Python FastAPI untuk layanan. PostgreSQL menjadi target penyimpanan bersama. [Roadmap produk dan AI](docs/development/roadmap.md) membedakan rencana, bukti uji dan kesiapan rilis.

## Coba pahami satu keputusan

Sebuah warung menaikkan harga jual dari Rp10.000 menjadi Rp10.500. Jika 100 porsi terjual, uang akhir minggu diperkirakan Rp1.250.000. Jika hanya 90 porsi terjual, jawabannya bergantung pada pembelian bahan.

| Keadaan | Uang akhir minggu | Dibandingkan batas Rp1.230.000 |
|---|---:|---:|
| Bahan dibeli untuk 90 porsi | Rp1.215.000 | Kurang Rp15.000 |
| Bahan untuk 100 porsi sudah dibayar | Rp1.145.000 | Kurang Rp85.000 |

Pertanyaan berikutnya ialah berapa porsi yang bahannya sudah dibayar. Jika bumbu khas habis, periksa dahulu apakah menu tersebut masih bisa dijual. [Logika produk](docs/PLD.md) juga membahas grosir, piutang, pembatalan jasa, resep bersama dan pemindahan antar cabang.

## Mulai sesuai kebutuhan

| Saya ingin… | Buka |
|---|---|
| Memahami alasan ARSA dibuat, siapa penggunanya dan bagaimana pemilik mengambil keputusan | [Kebutuhan bisnis](docs/BRD.md) dan [perjalanan pengguna](docs/PRD.md) |
| Memeriksa rumus, keadaan darurat dan contoh per sektor | [Logika produk](docs/PLD.md) dan [sumber harga pasar](docs/references/harga.md) |
| Merancang tampilan ponsel, desktop dan percakapan panjang | [Sistem desain dan contoh layar](docs/ui/DSD.md) |
| Memahami sesi, PostgreSQL, batas usaha, pembatalan dan alur AI | [Spesifikasi sistem](docs/TSD.md), [tanggung jawab agen](docs/architecture/arsip/tanggung-jawab.md) dan [pilihan teknologi](docs/references/stack.md) |
| Memilih pekerjaan yang tidak bertabrakan | [Tim dan cara kerja](docs/development/README.md), [urutan issue](docs/development/urutan-issue.md) dan [daftar keputusan](docs/development/keputusan.csv) |
| Menilai bukti sebelum review atau demo | [Pengujian](docs/testing/README.md), [evaluasi agen](docs/testing/AGENT-EVALUATION.md) dan [persiapan kompetisi](docs/competition/README.md) |

## Tiga identitas untuk simulasi

Ambil objek berdasarkan ID dari [data akun sintetis](tests/fixtures/shared/akun.json) dalam pengujian terisolasi. Tidak ada kata sandi atau akun jaringan yang dibuat. Ketiga peran ini mewakili pengguna aplikasi. Setiap pengembang tetap menggunakan akun GitHub pribadinya.

| ID dan alamat contoh | Peran | Coba periksa |
|---|---|---|
| uji-01 · pemilik@example.invalid | Pemilik beberapa usaha | Pilih Dapur Barat atau Timur, gudang grosir atau studio jasa. Tinjau keputusan dalam satu usaha yang dipilih |
| uji-02 · pengelola@example.invalid | Pengelola Dapur Barat | Simulasikan pilihan. Akses ke Timur, usaha lain dan persetujuan final harus ditolak |
| uji-03 · admin@example.invalid | Super admin layanan | Periksa kesehatan layanan. Catatan dan keputusan usaha tetap tertutup |

Ketika aplikasi tersedia, gunakan adapter uji untuk memasok identitas tersebut. Jangan membuat tombol ganti peran dalam aplikasi produksi. Jangan memasukkan akun atau transaksi uji sebagai data awal pengguna.

## Menjalankan pemeriksaan di komputer

Gunakan checkout Git lengkap, Python 3.10 atau lebih baru, Bash, Git dan Go. Perintah pertama hanya membutuhkan Python dan Git. Pemeriksaan fondasi mengunduh alat Go pada pemakaian awal. Uji izin GitHub yang terpisah memerlukan Node.js dengan dukungan node:test.

```bash
python3 scripts/quality.py fixtures
python3 scripts/quality.py quick
python3 scripts/quality.py full --base origin/main
node --test tests/quality/main-access.test.cjs
```

- [check-foundation.sh](scripts/check-foundation.sh) memeriksa perubahan Git, dokumen wajib, sintaks workflow dan tanda rahasia di riwayat commit.
- [quality.py](scripts/quality.py) menjalankan pemeriksaan menurut kebutuhan. Quick memeriksa fondasi, sintaks dan data. Full juga menjalankan pengujian alat serta pemeriksaan aplikasi yang sudah tersedia. Untuk seluruh riwayat, jalankan full tanpa parameter dasar.
- [main-access.test.cjs](tests/quality/main-access.test.cjs) memeriksa kebijakan PR dengan respons GitHub tiruan. [Kasus agen](tests/fixtures/agent/kasus.json) berisi tujuan dan hasil yang diharapkan. [Warung](tests/fixtures/shared/warung.json) menyediakan angka pembanding. Lihat [daftar seluruh bahan uji](docs/testing/README.md).
- PASS hanya berlaku untuk pemeriksaan tersebut. NOT TESTED berarti belum dijalankan. Jangan memakai keberhasilan pemeriksaan berkas sebagai bukti bahwa login, model, pembayaran atau integrasi aplikasi berhasil.

## Bekerja bersama

Ivano mengoordinasikan proyek, review dan refactoring. Rangga, Alfatih dan Choirbas mengembangkan fitur. Ikuti [panduan kerja](AGENTS.md) dan [prosedur jurnal](docs/decisions/README.md). Periksa issue yang sudah ada sebelum membuka pekerjaan baru. Mulai setiap fitur dari tampilan yang dapat diuji dengan data rekaan.

Semua perubahan ke main melalui PR. [Template PR](.github/pull_request_template.md) membantu peninjau melihat tujuan, kriteria, bukti dan batas pengujian. Untuk dokumentasi, tandai bagian aplikasi yang tidak berlaku dan jelaskan alasannya. Kontributor luar memerlukan persetujuan pemilik atas revisi terbaru.

## Hak penggunaan

Baca [ketentuan penggunaan terbatas](LICENSE). Penggunaan layanan tidak memberikan izin umum untuk menerbitkan ulang kode. Hak yang pernah diberikan melalui [MIT](LICENSE-MIT-previous.txt) tetap berlaku pada materi terkait. Selama repositori publik, [ketentuan GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) tetap mengizinkan pengguna melihat dan melakukan fork di GitHub. Jangan menyimpan rahasia atau dokumen usaha nyata di sini.
