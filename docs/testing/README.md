# Verifikasi fondasi dan produk

Mulai dari [matriks kebutuhan dan bukti](keterlacakan.md). Jalankan [uji contoh OpenAPI](../api/README.md) sebelum integrasi. Setelah layanan tersedia, ulangi [skenario penerimaan](penerimaan.md) dengan implementasi nyata dan catat revisi tiap komponen.

Pemilik tugas menjalankan pemeriksaan dari akar checkout Git bersih dengan Bash, Git dan Go. Gunakan `bash scripts/check-foundation.sh` untuk seluruh riwayat yang dapat dijangkau dari HEAD. Untuk perubahan sejak revisi tertentu, tambahkan SHA dasar sebagai argumen. Perintah memerlukan akses modul Go pada pemakaian pertama.

[Workflow CI](../../.github/workflows/ci.yml) menjalankan [skrip fondasi](../../scripts/check-foundation.sh) melalui runner pada PR, push ke main, rilis dan pemicu manual. Skrip mencetak SHA HEAD, memeriksa whitespace dan penanda konflik dengan Git, keberadaan dokumen, sintaks workflow dengan actionlint dan pola rahasia pada riwayat terkait dengan Gitleaks. Versi alat dipatok untuk mengulang pemeriksaan. Keduanya hanya alat pengembangan. Jangan memasukkan rahasia ke riwayat meski pemindai tidak mendeteksinya.

Exit 0 hanya membuktikan pemeriksaan tersebut untuk revisi yang dicetak. Git juga memeriksa perubahan lokal pada file terlacak. Pemindaian rahasia hanya mencakup riwayat commit. Jika gagal, perbaiki penyebab dan ulangi pada revisi baru. Jika kredensial terpapar, cabut dan rotasi sebelum menangani riwayat bersama pemilik repo.

## Alur kas di peramban

Gunakan Node.js 20 atau lebih baru, npm dan Chrome atau Chromium. Jika peramban tidak ada di PATH, arahkan `CHROME_BIN` ke programnya. Dari akar repo, jalankan `(cd web && npm ci)`, lalu `bash scripts/quality/e2e.sh`. Perintah membangun ulang ekspor lokal dan memeriksa halaman Usaha, Risiko dan Rencana. Playwright menguji halaman Usaha pada lebar 320 dan 1440 piksel tanpa layanan luar.

Gunakan keyboard untuk memasukkan saldo Rp1.300.000, batas aman Rp1.230.000 dan biaya tetap Rp100.000. Harapkan kekurangan Rp30.000. Kosongkan saldo. Hasil lama harus hilang sebelum formulir dikirim lagi. Periksa pesan kesalahan, koreksi saldo menjadi Rp1.330.000 dan pastikan hasil tepat pada batas. Kosongkan semua isian untuk kembali ke keadaan awal.

Unduh artefak CI `alur-kas-<SHA>` selama tujuh hari. Di komputer, lihat `artifacts/quality/public/core-02/`. Periksa tangkapan layar dan buka rekaman dari folder web dengan `npx playwright-core show-trace ../artifacts/quality/public/core-02/320-trace.zip`. Gunakan data sintetis saja. PASS berlaku untuk alur kas lokal. Perjalanan dengan login, penyimpanan dan layanan nyata tetap perlu dibuktikan di #65.

## Runner kualitas

Gunakan Python 3.10 atau lebih baru dari akar checkout. Runner memakai pustaka standar. Jalankan perintah sesuai risiko dan [gate A–F](QUALITY-GATES.md). Lihat [strategi 17 lapisan](TESTING-STRATEGY.md) dan [evaluasi agen](AGENT-EVALUATION.md).

```bash
python3 scripts/quality.py quick
python3 scripts/quality.py full
python3 scripts/quality.py full --base origin/main
```

| Mode | Cakupan |
|---|---|
| `foundation` | Skrip fondasi, termasuk diff lokal file terlacak, actionlint dan Gitleaks pada riwayat commit |
| `syntax`, `fixtures` | Sintaks skrip Python dan Bash, atau kontrak dan konsistensi data sintetis |
| `quick` | Ketiga pemeriksaan dasar di atas |
| `self-test` | Kasus negatif runner dalam repositori sementara |
| `frontend`, `backend`, `unit`, `contract` | Pemeriksaan aplikasi melalui skrip modul saat tersedia |
| `integration`, `e2e`, `agent`, `production` | Integrasi nyata, perjalanan browser, runtime agen atau artefak produksi |
| `full` | Quick, self-test dan gate aplikasi lokal yang aktif. Tanpa deployment atau panggilan model berbayar |
| `release` | Verifikasi target rilis secara terpisah setelah full |

Kode keluar 0 berarti semua pemeriksaan aktif yang dijalankan lulus. Kode 1 menandai kegagalan. Kode 2 menandai hambatan atau tidak ada pemeriksaan yang dapat dijalankan untuk perintah itu. Mode tunggal yang belum tersedia tidak menghasilkan sukses. Periksa setiap baris hasil. SHA dengan working tree berubah belum membuktikan kondisi commit bersih. Gitleaks memindai commit, jadi jalankan kembali setelah commit dan sebelum push.

Runner menyembunyikan keluaran mentah proses anak. Untuk diagnosis lokal, jalankan skrip terkait secara langsung dalam lingkungan tanpa kredensial privat. Contohnya `python3 tests/quality/test_runner.py -v` atau `python3 tests/quality/test_fixtures.py -v`. Jangan menempelkan keluaran sensitif ke PR.

## Siapkan skenario sebelum implementasi

Setiap issue wajib menyertakan fixture yang bisa dipakai ulang atau langkah uji dengan kondisi awal, tindakan dan hasil terukur. Untuk dokumentasi, misalnya, periksa apakah pengisi formulir dapat melewati kolom skenario yang wajib. Tuliskan alasan bila suatu kasus tidak relevan.

Gunakan konteks UMKM Indonesia dan data sintetis. Jangan gunakan data pribadi nyata tanpa izin atau masukkan data sensitif ke repositori publik. Jaga hubungan produk, bahan, volume, periode, satuan dan arus kas. Tetapkan tanggal, input dan sumber acak bila diperlukan agar hasil dapat diulang. Tentukan ekspektasi secara independen dari kode yang diuji. Mock harus dapat menghasilkan kegagalan yang relevan. Jangan membuat mock yang selalu lulus. Uji juga respons yang salah, misalnya kas Rp1.300.000 setelah biaya naik. Pengujian harus mendeteksi selisih Rp100.000 terhadap hasil yang benar untuk 100 porsi.

Contoh yang dapat dipakai ulang mengikuti [simulasi warung satu minggu](../PLD.md). Saldo awal Rp1.000.000, biaya tetap Rp100.000, harga jual Rp10.000 dan bahan Rp7.000 per porsi. Pembelian mengikuti volume penjualan. Semua dibayar tunai.

| Kasus | Tindakan atau masukan | Hasil yang diharapkan |
|---|---|---|
| Normal | Jual 100 porsi | Kas akhir Rp1.200.000 |
| Kosong | Hapus biaya bahan | Minta nilai biaya dan tahan kalkulasi |
| Tidak valid | Masukkan −1 porsi | Tolak volume dan pertahankan isian lain |
| Ekstrem | Usaha tutup seminggu, volume dan pembelian nol | Biaya tetap dibayar, kas akhir Rp900.000 |
| Gagal | Layanan AI tidak merespons | Pertahankan input, tawarkan simulasi manual dan jangan tampilkan saran palsu |

## Uji UI sebelum menghubungkan sistem

1. Sepakati kontrak input, keluaran, satuan dan kesalahan. Gunakan adapter tiruan pada lingkungan uji untuk menggerakkan UI akhir. Verifikasi bahasa pengguna, aksi nyata, keadaan kosong, pemulihan dan hasil. Lampirkan tangkapan layar dan persetujuan UI.
2. Setelah persetujuan, bangun sistem dan uji aturan bisnis dengan data terkendali. Hubungkan implementasi nyata melalui kontrak yang sama. Ulangi skenario UI. Dokumentasikan perbedaan kontrak sebelum mengubah UI.
3. Simpan bahan uji menurut modul, misalnya `tests/simulasi/fixtures/`, `tests/simulasi/mocks/` dan `tests/simulasi/harness/` sesuai kebutuhan. Injeksi adapter tiruan hanya dari titik masuk pengujian. Jangan impor bahan uji dari kode produksi atau gunakan fixture sebagai data awal pengguna.
4. Untuk perubahan aplikasi, bangun artefak produksi lalu jalankan di lingkungan terisolasi dengan akun baru. Periksa isi bundle, daftar rute, provider yang aktif dan UI. Pastikan akun kosong dari data contoh, endpoint mock tidak tersedia, dan tidak ada kontrol pengembangan atau detail internal. Putuskan akses provider dalam uji terkendali. Respons harus menjelaskan kegagalan tanpa beralih ke mock atau jawaban statis. Blokir rilis bila ada kebocoran. Pastikan pendaftaran pengguna produksi tidak menjalankan seed fixture dan tombol yang terlihat benar-benar menjalankan tindakan yang dijanjikan.

## Bedakan lingkup bukti

Catat hasil tiap tingkat secara terpisah. Kelulusan satu tingkat tidak otomatis meluluskan tingkat lain.

| Tingkat | Bukti minimum |
|---|---|
| UI verified with fixture | Interaksi pengguna dengan fixture, hasil terlihat, tangkapan layar dan persetujuan UI |
| System verified with test data | Logika sistem yang diimplementasikan menghasilkan nilai yang diharapkan untuk data uji |
| Integration verified with real implementation | UI dan komponen nyata berkomunikasi sesuai kontrak, termasuk jalur gagal, tanpa mock pada batas yang diklaim |
| End-to-end verified | Alur lengkap pengguna dari input hingga hasil akhir pada aplikasi terintegrasi, termasuk persistensi bila relevan |

Issue UI boleh ditutup setelah kriteria UI terpenuhi dengan fixture. Fitur tetap terbuka sampai integrasi nyata berhasil dan seluruh kriteria fitur terbukti. Cantumkan bagian yang masih memakai mock. Jangan mengklaim E2E dari tes komponen.

## Bukti per kriteria

Gunakan PASS hanya untuk pemeriksaan yang dijalankan dan memenuhi ekspektasi. Gunakan FAIL bila hasil menyimpang, BLOCKED bila ada penghalang, NOT TESTED bila belum dijalankan dan NOT APPLICABLE bila di luar lingkup. Cantumkan lingkungan, revisi, input sintetis, hasil aktual dan lokasi bukti di PR. Label hijau fondasi tidak meluluskan kriteria produk.

| Saat komponen tersedia | Pemeriksaan yang harus ditambahkan | Status awal |
|---|---|---|
| Klien dan API | Format, lint, pemeriksaan tipe, instalasi terkunci, build bersih dan uji startup | NOT TESTED |
| Kalkulasi A–C | Unit test contoh [PLD](../PLD.md), pembagi nol, satuan, angka negatif, pembulatan dan sensitivitas volume | NOT TESTED |
| Penyimpanan | Integrasi transaksi, versi usang, konflik idempotensi, akses profil dan indeks dari usaha lain | NOT TESTED |
| Agen D | Uji alat asing, argumen ekstra, pembatasan biaya, provider gagal, penolakan dan persetujuan ganda | NOT TESTED |
| Perjalanan pengguna | E2E ponsel dari profil sampai menolak atau menyetujui draf. Uji keyboard, status gagal dan muat ulang | NOT TESTED |
| Pembelajaran E | Uji koreksi, pencabutan izin serta hasil lintas periode | NOT TESTED |
| Deployment aplikasi | Pemeriksaan pascarilis dan pemulihan versi | NOT TESTED |

Peninjau membandingkan hasil sebelumnya pada input sama dan memeriksa tes yang hilang, dilewati, atau kehilangan assertion. Sertakan kasus regresi terkecil untuk setiap bug. Blokir merge jika bukti wajib kurang.

## Pilih data uji sesuai keputusan

Seluruh kasus berada di luar aplikasi. Gunakan salinan baru setiap kali dan jangan membaca kolom hasil acuan sebagai masukan perhitungan. Contoh angka memakai rupiah, tanggal usaha 7–13 Desember 2026 dan satu pelunasan di pekan berikutnya.

| Berkas | Pemakaian dan hasil pembanding |
|---|---|
| [Akun](../../tests/fixtures/shared/akun.json) | Tiga identitas tanpa sandi. Pemilik, pengelola Barat dan super admin dengan hak berbeda |
| [Warung](../../tests/fixtures/shared/warung.json) | Lima skenario tunai dan satu hasil. Uji perubahan biaya, volume, usaha tutup dan selisih |
| [Arus](../../tests/fixtures/shared/arus.csv) | G1, G2, J1, C1. Baca berurutan per kasus, usaha dan lokasi. Pisahkan pelunasan 14 Desember. Dua sisi T1 saling meniadakan dalam total usaha |
| [Kapasitas](../../tests/fixtures/shared/kapasitas.json) | M1–M3 dan J2. Kurangi pesanan lain dan kerusakan, lalu periksa bahan atau waktu yang membatasi |
| [Harga](../../tests/fixtures/shared/harga.json) | H1–H6. Periksa wilayah, mutu, tanggal, berat hilang, nol dan dua harga yang sama-sama berlaku |
| [Kasus agen](../../tests/fixtures/agent/kasus.json) dan [kendali](../../tests/fixtures/agent/kendali.json) | Sepuluh kasus keputusan dan dua belas kasus akses, pembatalan serta pembacaan sumber. Ikuti [evaluasi](AGENT-EVALUATION.md) |

Jalankan `python3 scripts/quality.py fixtures` untuk memeriksa konsistensi data. Untuk bukti kegagalan, pada salinan sementara ubah saldo akhir G1 satu rupiah atau berikan cakupan usaha kepada super admin. Pemeriksaan harus gagal. Pulihkan salinan bersih lalu jalankan ulang. Jangan mengubah hasil acuan hanya untuk mendapatkan tanda lulus.

Untuk perlindungan GitHub jalankan `node --test tests/quality/main-access.test.cjs` secara terpisah dengan Node.js yang mendukung node:test. Berkas itu menguji keputusan workflow dengan respons GitHub tiruan. Ia tidak memverifikasi hak pengguna ARSA. Mode full pada saat penulisan belum menyertakan perintah Node tersebut.

## Pemeriksaan prompt

[Protokol 20 prompt](AGENT-EVALUATION.md) memisahkan uji data, evaluasi hasil terstruktur dan peninjauan bahasa. Perintah `python3 scripts/quality.py fixtures` memeriksa acuan serta kasus kegagalan penilai. [Penilai lokal](../../scripts/evaluate_prompts.py) menerima hasil satu putaran. Ia tidak memanggil model, membuat jawaban atau mengganti pengujian integrasi.
