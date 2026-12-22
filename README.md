# ARSA — Asisten Resiliensi dan Strategi Adaptif

ARSA dirancang untuk membantu pemilik usaha memutuskan apa yang bisa dilakukan ketika uang, bahan, tenaga atau waktu tidak cukup. Pemilik dapat memeriksa alasan, membandingkan pilihan dan menolak saran.

**Status proyek per 20 Desember 2026.** Repositori ini menyediakan rancangan, contoh usaha rekaan dan alat pemeriksaan. Belum ada aplikasi yang dapat dipakai untuk masuk, server produksi, database aktif atau akun pengguna yang bisa digunakan untuk login.

Tim memilih Next.js dengan TypeScript untuk web dan Python FastAPI untuk layanan. PostgreSQL menjadi target penyimpanan bersama. [Roadmap produk dan AI](docs/development/roadmap.md) membedakan rencana, bukti uji dan kesiapan rilis.

## Untuk siapa dan apa yang bisa diputuskan

Pemilik warung, grosir, usaha jasa dan beberapa cabang perlu tahu apakah mereka bisa memenuhi pesanan sambil menjaga uang untuk kewajiban berikutnya. Lima kemampuan yang dirancang mengikuti keputusan tersebut.

1. Catat kas, kewajiban, bahan, waktu kerja dan batas yang tidak boleh dilanggar.
2. Periksa perubahan harga atau gangguan pasokan berdasarkan sumber, tanggal dan kondisi usaha.
3. Bandingkan pilihan saat jumlah pembeli, biaya atau kapasitas berubah.
4. Minta asisten menjelaskan langkah yang layak. Pemilik bisa mengubah, menolak atau menyetujui rencana.
5. Bandingkan hasil yang terjadi dengan perkiraan. Pemilik memilih apa yang boleh diingat.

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

## Dari layar pertama sampai rilis

| Tahap | Panduan dan hasil yang perlu diperiksa |
|---|---|
| Rancang alur | Ikuti [perjalanan layar](docs/ui/perjalanan.md) untuk keadaan kosong, koreksi, pembatalan dan pemulihan. |
| Hubungkan aplikasi | Cocokkan [diagram sistem](docs/architecture/sistem.md), [model data](docs/architecture/data.md) dan [contoh permintaan serta respons](docs/api/README.md) dengan [OpenAPI](docs/api/openapi.yaml). |
| Batasi tindakan | Periksa [cara agen memilih alat](docs/architecture/agen.md) dan [izin tiap peran](docs/architecture/keamanan.md), termasuk akses antarusaha dan pencabutan izin. |
| Buktikan hasil | Temukan issue di [matriks bukti](docs/testing/keterlacakan.md). Ulangi [sepuluh langkah dan dua belas kasus gagal](docs/testing/penerimaan.md). |
| Siapkan rilis | Gunakan [panduan instalasi, rilis dan pemulihan](docs/operations/runbook.md) untuk mencatat versi, menguji pemulihan dan menilai kesiapan demo. |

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


## Menjalankan web dan layanan

Pada revisi yang sudah menyertakan [web CORE-02](https://github.com/IvanoWisnuBudiLaras/ARSA/pull/78), gunakan Node.js dan npm yang kompatibel dengan paket Next.js. Dari akar repositori, pastikan `web/package-lock.json` tersedia, lalu jalankan perintah berikut. Buka alamat lokal yang dicetak Next.js.

```bash
cd web
npm ci
npm run check
npm test
npm run build
npm run dev
```

```bash
cd api
uv sync --frozen --group dev
ARSA_ENV=development \
ARSA_DATABASE_URL="sqlite:///./arsa.db" \
ARSA_ALLOWED_ORIGINS="http://127.0.0.1:3000" \
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

Pemeriksaan dokumen dan data rekaan tidak memerlukan kunci AI. Berikut konfigurasi layanan yang dipakai saat ini dan target rilis. [Panduan operasi](docs/operations/runbook.md) menjelaskan variabel lain, cara memeriksa instalasi dan kapan rilis harus ditahan.

| Tempat | Variabel | Tujuan |
|---|---|---|
| Web di Vercel | `NEXT_PUBLIC_API_BASE_URL` | Alamat publik layanan untuk lingkungan terkait |
| FastAPI (aktif) | `ARSA_ENV`, `ARSA_ALLOWED_ORIGINS`, `ARSA_DATABASE_URL` | Lingkungan (`development`, `test`, `staging`, `production`), origin web ASCII/punycode yang diizinkan, dan URL PostgreSQL (`sqlite://` hanya untuk lokal/tes) |
| Layanan AI (target) | `AI_ENABLED`, `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_BUDGET_LIMIT` | Batasi model dan biaya di server. Jangan menaruh kunci di web |

**Akses demo belum tersedia.** Ketiga identitas di atas hanya untuk pengujian lokal. Sebelum pengiriman, lengkapi perintah instalasi FastAPI dan migrasi yang teruji, tautan aplikasi serta cara masuk ke ruang demo terisolasi. Uji dari perangkat tanpa sesi tim, termasuk penggunaan alat oleh agen, penolakan rencana dan pembacaan ulang hasil.

## Bekerja bersama


Ivano mengoordinasikan proyek, review dan refactoring. Rangga, Alfatih dan Choirbas mengembangkan fitur. Ikuti [panduan kerja](AGENTS.md) dan [prosedur jurnal](docs/decisions/README.md). Periksa issue yang sudah ada sebelum membuka pekerjaan baru. Mulai setiap fitur dari tampilan yang dapat diuji dengan data rekaan.

Semua perubahan ke main melalui PR. [Template PR](.github/pull_request_template.md) membantu peninjau melihat tujuan, kriteria, bukti dan batas pengujian. Untuk dokumentasi, tandai bagian aplikasi yang tidak berlaku dan jelaskan alasannya. Kontributor luar memerlukan persetujuan pemilik atas revisi terbaru.


## Kompetisi dan kredit

[Ketentuan GDGoC IPB Tech League](docs/competition/README.md) mewajibkan repositori publik. Kirim tiga dokumen dan tiga tautan sebelum **6 Januari 2027 pukul 23.59 WIB**. Bekukan versi saat tenggat dan pertahankan akses sampai **19 Januari 2027 pukul 23.59 WIB**.

Tim ARSA bertanggung jawab atas karya dan verifikasi hasil. Codex membantu penyusunan dokumentasi, contoh dan pemeriksaan. Catat seluruh bantuan AI aktual dalam deklarasi orisinalitas. Lengkapi kredit pustaka, aset dan izin data sesuai versi yang dikirim. [Katalog sumber harga](docs/references/harga.md) membedakan referensi pasar dari transaksi usaha.

## Hak penggunaan


Baca [ketentuan penggunaan terbatas](LICENSE). Penggunaan layanan tidak memberikan izin umum untuk menerbitkan ulang kode. Hak yang pernah diberikan melalui [MIT](LICENSE-MIT-previous.txt) tetap berlaku pada materi terkait. Selama repositori publik, [ketentuan GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) tetap mengizinkan pengguna melihat dan melakukan fork di GitHub. Jangan menyimpan rahasia atau dokumen usaha nyata di sini.
