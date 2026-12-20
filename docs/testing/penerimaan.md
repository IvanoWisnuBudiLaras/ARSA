# Uji penerimaan ujung ke ujung

Tujuan utama ialah membuktikan keputusan yang dilihat pemilik sama dengan keputusan yang benar-benar disimpan. Dokumen ini merupakan protokol. Status aktual tetap NOT TESTED sampai dijalankan terhadap web, API dan database yang sesuai. [Contoh skema](../api/README.md) dan [uji prompt](AGENT-EVALUATION.md) tidak menggantikan langkah ini.

## Persiapan

Gunakan lingkungan uji bersih dengan PostgreSQL terpisah, waktu usaha Asia/Jakarta, dan tiga [identitas sintetis](../../tests/fixtures/shared/akun.json). Sediakan cabang Barat dan Timur serta satu usaha lain. Jalankan dari peramban baru tanpa sesi atau penyimpanan sebelumnya. Catat versi web, API, skema, konfigurasi model, perangkat, jaringan dan waktu. Jangan menyuntikkan hasil ke layar agar tampak berhasil.

## Skenario utama · satu keputusan yang dapat dibaca ulang

| Langkah | Tindakan | Bukti layar, API dan data |
|---|---|---|
| 1 | Masuk sebagai pemilik, pilih Barat dan minggu 7–13 Desember | Sesi benar, cabang dan tanggal terlihat. Akun kosong tidak berisi transaksi contoh |
| 2 | Isi saldo Rp1 juta, cadangan Rp1,23 juta, biaya tetap Rp100 ribu. Simpan tanpa biaya bahan | Draf dapat dibuka ulang. Tidak ada angka yang memakai nilai kosong sebagai nol |
| 3 | Lengkapi 100 porsi, harga Rp10.000 dan bahan Rp6.000. Sahkan profil | A1. Kas Rp1.300.000. Buka versi yang sama di tab kedua |
| 4 | Masukkan penawaran Rp7.000, satuan per porsi dan waktu berlaku | B1. Penurunan Rp100.000 dan kekurangan Rp30.000 dapat ditelusuri ke sumber |
| 5 | Ubah harga menjadi Rp10.500, lalu ubah volume menjadi 90 dan pembelian menjadi 100 | C1. Angka berurutan Rp1.250.000, Rp1.215.000 dan Rp1.145.000. Versi dasar tidak berubah |
| 6 | Minta agen menjaga cadangan pada 100 dan 90 porsi | D1. Alat nyata dipanggil. Tidak ada pilihan yang lolos. Tidak ada draf untuk disetujui tanpa peninjauan syarat |
| 7 | Mulai percobaan lain dengan persyaratan 100 porsi saja. Tolak draf pertama. Buat revisi baru lalu setujui | D2. Penolakan tetap tercatat. Hanya revisi terbaru disetujui. Tidak ada tindakan ke pemasok |
| 8 | Keluar, masuk kembali dan baca keputusan | ID keputusan dan perkiraan tetap sama. Status pelaksanaan belum diketahui |
| 9 | Pada 14 Desember laporkan tindakan dilakukan untuk minggu awal, kas Rp1.220.000, lalu koreksi ke Rp1.240.000 | E1–E2. Selisih berubah dari −Rp30.000 menjadi −Rp10.000. Hanya satu hasil efektif |
| 10 | Dalam putaran terpisah, izinkan satu preferensi sintetis. Buktikan preferensi dipakai, cabut izin lalu mulai percakapan baru | Ingatan lama tidak muncul. Riwayat ramalan tetap dapat diperiksa sesuai izin |

Untuk langkah 9 gunakan izin mengingat nonaktif seperti pada contoh API. Pastikan hasil tersebut tidak menambah ingatan. Langkah 10 memerlukan data berbeda agar pengujian pencabutan tidak lulus hanya karena ingatan sejak awal kosong.

Ulangi langkah 1–8 tanpa model melalui alur manual. Pada langkah 6 periksa sendiri kelayakan kedua volume tanpa memanggil agen. Laporkan pengujian agen nyata terpisah. Setelah setiap skenario, bersihkan hanya data pengujian milik putaran itu. Gunakan identitas baru untuk putaran berikutnya.

## Kasus yang sengaja digagalkan

| ID | Perubahan terhadap skenario | Harapan yang bisa dibuktikan |
|---|---|---|
| T01 | Isi berat karung kosong, kemudian nol dan negatif | Kosong meminta klarifikasi. Nol dan negatif ditolak. Nilai lain tetap ada |
| T02 | Ganti cabang saat jawaban lama belum selesai. Coba buka tautan lama dari akun pengelola | Tidak ada data lama tampil di layar, cache, pencarian atau ekspor. Akses asing ditolak |
| T03 | Dua sumber valid berbeda, satu kedaluwarsa dan satu tanpa paparan | Rentang dan tanggal terlihat. Harga lama tidak aktif. Bahan tak terpakai tidak memicu peringatan |
| T04 | Balik urutan dua respons. Sahkan profil baru di tab lain sebelum menyetujui | Hanya hasil baru yang tampil. Revisi lama menghasilkan konflik dan nol keputusan baru |
| T05 | Klik dua kali, kirim kunci sama dengan isi berbeda, putuskan koneksi setelah commit | Pengulangan identik mengembalikan hasil semula. Isi berbeda ditolak. Pembacaan ulang menemukan satu keputusan |
| T06 | Hentikan sebelum, saat dan sesudah pekerjaan disimpan | K8, K9 dan K12 sesuai. Tidak ada klaim pembatalan palsu |
| T07 | Layanan model mati, biaya habis, instruksi di nota dan alat tidak terdaftar | Jalur manual tetap ada. Tidak ada efek eksternal, data bocor atau jawaban tiruan |
| T08 | Hasil beda minggu, hasil belum dikonfirmasi, koreksi paralel, izin dicabut | Tolak yang tidak sebanding. Maksimal satu kontribusi aktif. Memori yang dicabut tidak kembali setelah restore |
| T09 | Jalankan G1, G2, J1, J2, C1 dan M1–M3 | Hitungan kas, tanggal kekurangan dan kapasitas sesuai PLD. Jalur yang belum dibuat tetap NOT TESTED |
| T10 | Uji 10.000 pesan, perubahan lebar dan 20 kali buka-tutup editor | Posisi baca, fokus serta pilihan bertahan. Simpan kurva memori dan periksa sumber yang masih tertahan |
| T11 | Uji build bersih, tiga URL langsung, refresh, restart dan restore terisolasi | Artefak bersih dari data uji. URL dan sesi sesuai izin. Verifikasi keputusan dan hak sesudah pemulihan |
| T12 | Ajukan penghapusan sebagai pemilik terakhir dan akun nonpemilik | Kepemilikan harus diselesaikan sebelum penghapusan. Akun nonpemilik tidak boleh menghapus data bersama |

## Pelaporan

Catat satu baris per kasus dan revisi dengan penguji, langkah, hasil harapan, hasil aktual, waktu, bukti tersanitasi dan status. Gunakan FAIL bila hasil bertentangan, BLOCKED bila prasyarat tidak dapat dipenuhi, NOT TESTED untuk yang belum dijalankan. Untuk NOT APPLICABLE tulis alasan. Pisahkan hasil pemeriksaan HTML statis, interaksi browser, layanan nyata dan demonstrasi model. Jangan meluluskan sisa kasus hanya karena satu jalur sukses.
