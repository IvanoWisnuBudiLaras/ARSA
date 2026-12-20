# Keamanan, perizinan dan respons insiden

Rancangan untuk pemeriksaan sebelum demonstrasi dan sebelum data nyata. Bukti kelulusan memerlukan layanan berjalan. Gunakan data rekaan dan lingkungan uji yang dimiliki tim. Perlakukan tautan publik, berkas, teks model dan nilai dari peramban sebagai data tidak tepercaya.

## Matriks izin aplikasi

| Tindakan | Pengunjung | Pencatat | Pengelola | Pemilik | Super admin |
|---|---|---|---|---|---|
| Memulai verifikasi kontak | Terbatas | Ya | Ya | Ya | Jalur admin |
| Menulis draf yang ditugaskan | Tidak | Ya | Cabang berizin | Usaha sendiri | Tidak |
| Membaca profil sah dan risiko | Tidak | Hanya rincian tugas | Cabang berizin | Usaha sendiri | Tidak |
| Menjalankan simulasi dan membuat draf rencana | Tidak | Tidak | Cabang berizin | Usaha sendiri | Tidak |
| Mengesahkan profil, memutuskan dan mengoreksi hasil | Tidak | Tidak | Tidak | Usaha sendiri | Tidak |
| Mengubah keanggotaan usaha | Tidak | Tidak | Tidak | Usaha sendiri, verifikasi ulang | Tidak |
| Melihat dan mencabut ingatan pribadi | Tidak | Tidak aktif | Tidak aktif | Milik sendiri | Tidak |
| Membaca status layanan agregat dan meninjau penyalahgunaan | Tidak | Tidak | Tidak | Tidak | Ya, dengan autentikasi tambahan |
| Menutup akun pribadi | Tidak | Sendiri | Sendiri | Setelah memeriksa kepemilikan | Jalur administratif tersendiri |

Hak yang belum dibangun tetap tertutup. Peran administratif tidak mewarisi hak keuangan usaha. Pemilik beberapa usaha memilih satu konteks aktif. Untuk setiap baris uji akun sah, akun salah, hak dicabut, objek usaha lain dan sesi kedaluwarsa. Ulangi lewat antarmuka dan permintaan API langsung di lingkungan uji. Simpan hanya status, ID sintetis dan hasil pengamatan. [K1–K12](../../tests/fixtures/agent/kendali.json) meliputi sebagian matriks.

## Ancaman, kontrol dan bukti

| Batas | Pencegahan yang diperlukan | Bukti negatif untuk menerima perubahan |
|---|---|---|
| Pendaftaran publik | Batas kirim, percobaan dan antrean per jaringan serta akun. Kode sekali pakai, respons netral dan verifikasi tambahan berbasis risiko | Kode lama, kode dipakai ulang dan undangan dicabut gagal. Pengguna sah pada jaringan bersama masih punya jalur bantuan |
| Sesi perangkat bersama | HTTPS, cookie Secure dan HttpOnly, rotasi, asal yang diizinkan, CSRF, batas waktu dan pencabutan | Permintaan tanpa token ditolak. Keluar lalu kembali tidak memunculkan halaman privat. Login ulang tidak mengirim keputusan lama |
| API dan basis data | Izin eksplisit sebelum membaca, kueri berparameter, pembatasan baris dan kunci asing gabungan | ID usaha lain menghasilkan 404, hak tindakan kurang menghasilkan 403. Uji setelah timeout dan koneksi dipakai ulang |
| Dokumen | Daftar jenis yang didukung, pemeriksaan isi, batas ukuran setelah ekstraksi, isolasi penyimpanan dan masa berlaku unduh | Berkas rusak atau format keliru ditahan. Tidak ada makro aktif, akses silang atau ekspor teks menjadi formula |
| Sumber luar | Tujuan jaringan terdaftar, validasi tujuan ulang setelah pengalihan, batas ukuran dan waktu, pisahkan instruksi dan data | Tujuan tidak diizinkan berhenti sebelum diakses. Kegagalan sumber tidak mengubah harga terakhir menjadi fakta hari ini |
| Model dan alat | Konteks minimum, batas biaya, skema tertutup, pemeriksaan hak sebelum setiap alat dan sebelum commit | K7 tidak memicu alat, K10 tidak diblokir hanya karena kata tertentu. Respons yang tidak memiliki bukti angka tidak ditampilkan sebagai hasil |
| Pembayaran dan tindakan | Demo hanya menyimpan keputusan. Tidak ada kemampuan transaksi eksternal dalam izin agen | Ketukan ganda, dua tab, perubahan harga, koneksi terputus dan pengiriman ulang menghasilkan paling banyak satu keputusan sah |
| Build dan akses publik | Pisahkan lingkungan, lakukan pemindaian Git, periksa hasil ekspor dan source map, batasi izin CI | Tidak ada token layanan, dokumen privat atau identitas internal dalam berkas publik. Preview tidak mendapat data produksi |
| Tautan juri | Ruang sintetis terisolasi, akun tanpa akses administratif, batas konsumsi, pemulihan keadaan awal | Dua sesi juri tidak mencemari hasil satu sama lain. Kode undangan tim atau akun utama tidak diperlukan |
| Observabilitas | Batasi pembaca, samarkan nilai, catat versi dan status tanpa prompt, bukti mentah atau isi transaksi | Inspeksi log sukses, gagal dan timeout dengan penanda sintetis. Tidak satu pun rahasia uji muncul dalam log atau artefak |

## Data dan siklus hidup

| Jenis | Penyimpanan minimum | Pencabutan dan pemulihan |
|---|---|---|
| Kontak dan tantangan | Kontak seperlunya, representasi kode terlindungi dan masa berlaku | Hapus tantangan habis masa berlaku. Cabut sesi saat kontak berubah |
| Angka usaha dan keputusan | Versi, pelaku, sumber, periode dan status yang diperlukan untuk rekonsiliasi | Pisahkan penghapusan akun dari kepemilikan catatan bersama. Tinjau kewajiban penyimpanan terlebih dahulu |
| Dokumen sumber | Simpan hanya selama proses dan kebutuhan pemeriksaan yang disetujui. Batasi lokasi dan penerima | Hapus berkas sementara, pratinjau, hasil ekstraksi dan tautan cache saat masa akses berakhir |
| Percakapan dan preferensi | Konteks sesingkat mungkin, asal serta bukti izin. Hindari transkrip mentah | Cegah pengambilan konteks setelah pencabutan. Terapkan daftar penghapusan kembali pada pemulihan |
| Telemetri dan cadangan | Metrik agregat atau ID terbatas, cadangan terenkripsi dan terpisah | Rotasi akses, uji pemulihan privat dan buktikan penghapusan pada siklus cadangan berikutnya |

Sebelum data nyata, setujui tujuan, dasar pemrosesan, masa simpan, penanggung jawab dan prosedur penghapusan untuk setiap kategori. Bila belum disepakati, batasi demo pada data sintetis. Jangan menggunakan NPWP atau dokumen pribadi sebagai pengganti kendali laju trafik.

## Jika keamanan gagal

Hentikan jalur terdampak terlebih dahulu. Pertahankan waktu, versi, ID permintaan dan kategori risiko tanpa menyebarkan payload. Pemilik proyek menunjuk penanggung jawab insiden, menilai cakupan, mencabut akses atau merotasi kunci yang terkait dan menentukan pemberitahuan yang diperlukan. Peninjau lain memeriksa perbaikan dengan kasus semula dan kasus usaha kedua. Untuk kebocoran lintas usaha atau keputusan tanpa izin, jangan buka kembali sebelum isolasi dan rekonsiliasi terbukti. Ikuti [runbook](../operations/runbook.md) termasuk batas rilis selama pembekuan lomba.
