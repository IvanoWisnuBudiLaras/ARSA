# Verifikasi fondasi dan produk

Pemilik tugas menjalankan pemeriksaan dari akar checkout Git bersih dengan Bash, Git dan Go. Gunakan `bash scripts/check-foundation.sh` untuk seluruh riwayat yang dapat dijangkau dari HEAD. Untuk perubahan sejak revisi tertentu, tambahkan SHA dasar sebagai argumen. Perintah memerlukan akses modul Go pada pemakaian pertama.

[Workflow CI](../../.github/workflows/ci.yml) menjalankan [skrip fondasi](../../scripts/check-foundation.sh) melalui runner pada PR, push ke main, rilis dan pemicu manual. Skrip mencetak SHA HEAD, memeriksa whitespace dan penanda konflik dengan Git, keberadaan dokumen, sintaks workflow dengan actionlint dan pola rahasia pada riwayat terkait dengan Gitleaks. Versi alat dipatok untuk mengulang pemeriksaan. Keduanya hanya alat pengembangan. Jangan memasukkan rahasia ke riwayat meski pemindai tidak mendeteksinya.

Exit 0 hanya membuktikan pemeriksaan tersebut untuk revisi yang dicetak. Skrip tidak menguji perubahan lokal yang belum di-commit sebagai bagian dari diff Git. Jika gagal, perbaiki penyebab dan ulangi pada revisi baru. Jika kredensial terpapar, cabut dan rotasi sebelum menangani riwayat bersama pemilik repo.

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
