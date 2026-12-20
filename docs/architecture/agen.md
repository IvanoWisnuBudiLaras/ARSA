# Spesifikasi agen keputusan ARSA

Tujuan agen adalah membantu satu pemilik menilai akibat perubahan dan membuat keputusan yang dapat diperiksa. Agen boleh memilih urutan alat sesuai kebutuhan. Program menghitung, memvalidasi dan menyimpan hasil. Hanya manusia dapat memutuskan. Model, anggaran dan waktu maksimum harus ditetapkan untuk lingkungan uji sebelum model dipanggil. [ADR awal](arsip/tanggung-jawab.md) tetap berlaku.

## Jalur pemilihan dan penghentian

| Masukan | Langkah awal | Alasan berhenti atau melanjutkan |
|---|---|---|
| Sapaan atau definisi | Gunakan bantuan umum tanpa mengambil catatan usaha | Berhenti setelah menjawab. Tidak ada alasan untuk membaca transaksi |
| Harga naik tanpa satuan | Cari konteks yang sudah disahkan dan masih berlaku dalam lingkup yang diizinkan | Bila belum jelas, tanyakan per kilogram atau per porsi. Jangan menghitung dampak spekulatif |
| Risiko dengan penawaran yang berlaku | Baca profil, nilai hubungan dengan resep, hitung paparan dan alternatif | Sumber bertentangan memerlukan pilihan eksplisit. Tanpa bahan terkait, berhenti dengan keterangan tidak terpapar |
| Permintaan tindakan | Periksa sasaran, batas biaya dan skenario wajib. Susun draf hanya dari pilihan yang lolos | Bila seluruh opsi gagal, tampilkan kekurangan. Saat draf tersedia, tunggu keputusan pemilik |
| Tindakan ditolak atau dibatalkan | Hentikan rangkaian. Pertahankan data yang diizinkan | Jangan mengusulkan ulang tindakan sama kecuali pengguna meminta atau ada fakta baru yang relevan |
| Realisasi dikoreksi | Bandingkan periode dan revisi. Ganti satu kontribusi efektif | Tanyakan izin untuk asumsi mendatang. Koreksi saja tidak memberi hak menyimpan preferensi |

## Kontrak alat versi pertama

Identitas pengguna, usaha, cabang dan izin berasal dari server. Jangan menerima penggantinya dari model. Validasi atribut secara tertutup dan tolak properti asing. Referensi di bawah merujuk [kontrak API](../api/README.md).

| Alat | Masukan yang diizinkan | Keluaran untuk agen | Batas |
|---|---|---|---|
| read_profile | profile_id dan version | Satuan, periode, data minimum yang masih kurang dan referensi sumber | Baca saja. Jangan mengirim identitas atau seluruh dokumen ke penyedia |
| assess_risk | Referensi profil dan ID bukti yang sudah diperiksa | Risiko, keyakinan, dampak dan alasan pengecualian | Program membentuk RiskInput dari bukti terotorisasi. Jangan menerima tautan jaringan bebas |
| simulate | risk_id, version dan options | simulation_id, nilai tiap pilihan, jarak aman, asumsi dan batas yang gagal | Tidak bisa menimpa profil. Jalankan kembali bila jumlah dibeli atau versi berubah |
| draft_plan | simulation_id, option_id, goal, constraints, actions dan review_date | Rancangan, biaya, tenggat, referensi perhitungan dan status pending | Periksa kelayakan serta total biaya. Tidak bisa menyetujui, memesan atau membayar |

Jangan menyediakan alat untuk mengubah hak, menandai persetujuan, menghapus riwayat, menulis SQL atau menjalankan perintah bebas. Alat yang membuat keluaran turunan menggunakan kunci idempotensi dari server. Untuk perubahan yang menyentuh sumber data, buka formulir manusia dan periksa ulang izin saat dikirim.

## Jejak yang bisa diperiksa pengguna

Contoh simulasi tanpa klaim eksekusi nyata. Pemilik menetapkan sisa minimum Rp1.230.000 untuk volume 100 dan 90 porsi.

| Langkah | Bukti yang ditampilkan | Keputusan berikutnya |
|---|---|---|
| Ambil profil | Minggu 7–13 Desember, harga awal Rp10.000, bahan Rp6.000 dan jumlah awal 100 | Profil lengkap. Lanjutkan ke penawaran |
| Periksa bukti | Biaya Rp7.000, dampak −Rp100.000, jarak −Rp30.000 | Bandingkan tanpa tindakan dengan harga Rp10.500 |
| Uji 100 dan 90 | Rp1.250.000 dan Rp1.215.000 bila pembelian mengikuti penjualan | Opsi kedua gagal Rp15.000. Hentikan sebelum pembuatan draf |
| Pengguna mengoreksi jumlah dibeli | Bahan untuk 100 sudah dibayar. Kas 90 porsi tinggal Rp1.145.000 | Tandai hasil sebelumnya usang. Kekurangan menjadi Rp85.000 |
| Pemilik meminta pilihan lain | Jelaskan batas yang gagal dan minta alternatif yang boleh dihitung | Jangan mengurangi cadangan atau menganggap harga baru sudah disetujui |

Pada demonstrasi kedua, gunakan syarat berbeda yang dinyatakan pemilik sejak awal. Tampilkan draf, penolakan, lalu persetujuan atas revisi berbeda dan baca kembali keputusan sesudah memuat ulang. Tampilkan nama tindakan, waktu, sumber dan hasil teramati. Jangan menampilkan instruksi tersembunyi, kunci, isi log privat atau penalaran internal model.

## Pemilihan model dan biaya

Mulai dari alat deterministik dan satu adapter model yang lolos evaluasi. Gemini masih kandidat. Untuk definisi sederhana, jawaban bantuan terkurasi boleh dipakai dengan label yang jelas. Untuk tujuan multi-langkah, uji dukungan pemanggilan alat terstruktur, bahasa Indonesia, waktu respons, kebijakan data dan biaya per keputusan. Jangan meneruskan masalah ke penyedia lain tanpa persetujuan data.

Sebelum memanggil penyedia, reservasi anggaran secara atomik menurut akun dan usaha. Perkiraan biaya mencakup token masuk, batas token keluar, biaya alat dan percobaan ulang sesuai tarif yang dicatat tanggalnya. Rekonsiliasi dengan penggunaan aktual. Hentikan jika anggaran tidak tersedia, jumlah langkah habis, tenggat tercapai, izin berubah atau alat sama dipanggil dengan input sama tanpa kemajuan. Jangan memulai ulang otomatis ketika hasil tindakan masih tidak pasti.

## Pembelajaran dan penerimaan

Pencarian konteks harus menyaring keanggotaan, cakupan, persetujuan, kedaluwarsa dan versi sebelum mengurutkan relevansi. Utamakan koreksi terbaru yang disahkan untuk kondisi yang sama. Bila memori menentang pilihan saat ini, minta klarifikasi. Jangan melatih ulang dari transaksi atau memakai kemiripan lintas usaha. Bedakan sasaran, pelaksanaan, realisasi, koreksi dan izin. Ulangi P16–P19 setelah menghapus cache dan setelah memulihkan cadangan.

Bandingkan tiga kondisi pada kasus setara, yaitu jalur manual, agen tanpa memori dan agen dengan memori berizin. Gunakan [protokol prompt](../testing/AGENT-EVALUATION.md). Ukur ketepatan angka, keterlacakan bukti, kegagalan izin, koreksi yang konsisten, pertanyaan berulang, biaya dan waktu. Kondisi yang tidak dijalankan tidak masuk pembilang kelulusan. Satu tindakan tanpa izin atau kesalahan rupiah yang tidak bisa dijelaskan menahan rilis. Syarat lain ditetapkan sebelum evaluasi berdasarkan pengukuran awal. Ulangi seluruh kelompok terkait bila versi model, instruksi, skema, rumus, atau cakupan data berubah.
