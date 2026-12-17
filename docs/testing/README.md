# Verifikasi fondasi dan produk

Pemilik tugas menjalankan pemeriksaan dari akar checkout Git bersih dengan Bash, Git dan Go. Gunakan `bash scripts/check-foundation.sh` untuk seluruh riwayat yang dapat dijangkau dari HEAD. Untuk perubahan sejak revisi tertentu, tambahkan SHA dasar sebagai argumen. Perintah memerlukan akses modul Go pada pemakaian pertama.

[Workflow CI](../../.github/workflows/ci.yml) menjalankan [skrip fondasi](../../scripts/check-foundation.sh) pada PR dan push ke main. Skrip mencetak SHA HEAD, memeriksa whitespace dan penanda konflik dengan Git, keberadaan dokumen, sintaks workflow dengan actionlint dan pola rahasia pada riwayat terkait dengan Gitleaks. Versi alat dipatok untuk mengulang pemeriksaan. Keduanya hanya alat pengembangan. Jangan memasukkan rahasia ke riwayat meski pemindai tidak mendeteksinya.

Exit 0 hanya membuktikan pemeriksaan tersebut untuk revisi yang dicetak. Skrip tidak menguji perubahan lokal yang belum di-commit sebagai bagian dari diff Git. Jika gagal, perbaiki penyebab dan ulangi pada revisi baru. Jika kredensial terpapar, cabut dan rotasi sebelum menangani riwayat bersama pemilik repo.

## Bukti per kriteria

Gunakan PASS hanya untuk pemeriksaan yang dijalankan dan memenuhi ekspektasi. Gunakan FAIL bila hasil menyimpang dan NOT TESTED bila belum dijalankan. Cantumkan lingkungan, revisi, input sintetis, hasil aktual dan lokasi bukti di PR. Label hijau fondasi tidak meluluskan kriteria produk.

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
