# Persiapan kompetisi ARSA

Diperbarui 20 Desember 2026. Nama acara, edisi, tautan resmi dan buku panduan belum tersedia dalam bahan proyek yang diperiksa. Tim dapat berlatih dengan rencana ini. Semua prioritas, skenario dan peran di bawah adalah pedoman internal hingga dicocokkan dengan aturan penyelenggara.

## Informasi yang harus dibuktikan

| Perkara | Pertanyaan saat membaca panduan | Bukti yang perlu disimpan |
|---|---|---|
| Peserta | Berapa anggota diizinkan, siapa yang berhak ikut dan apakah mentor dihitung? | Halaman syarat, daftar peran dan konfirmasi pendaftaran di tempat privat |
| Jadwal | Kapan pendaftaran, periode pengerjaan, pembekuan kode, presentasi dan pengumpulan berakhir? | Tanggal, jam dan zona asal, konversi WIB serta tautan perubahan resmi |
| Masalah dan sasaran | Tema, kategori, wilayah dan pengguna apa yang diterima? | Kutipan pendek beserta halaman dan kaitannya ke BRD serta PRD |
| Teknologi | Haruskah memakai model, platform, layanan atau jumlah alat tertentu? Apakah fixture boleh untuk demo cadangan? | Ketentuan resmi, versi, bukti panggilan nyata dan batas biaya |
| Penilaian | Berapa bobot tiap unsur, ambang minimum dan alasan diskualifikasi? | Pemetaan setiap unsur ke bagian demo, bukti uji dan penanggung jawab |
| Data dan izin | Apakah perlu data nyata, persetujuan UMKM, atribusi atau larangan layanan luar? | Dasar penggunaan, ruang lingkup persetujuan dan prosedur penghapusan. Simpan dokumen pribadi di luar repo |
| Hak cipta dan repo | Apakah kode harus terbuka, boleh privat, atau hanya perlu akses baca juri? Apakah kerja sebelum lomba diperbolehkan? | Aturan akses, lisensi dependensi, asal materi dan persetujuan pemegang hak |
| Penyerahan | Apa format video, bahasa, durasi, ukuran berkas, alamat aplikasi, akun juri dan formulir? | Daftar berkas akhir, revisi, pengujian tautan dari luar tim serta tanda terima |

Setiap baris masih perlu konfirmasi. Saat panduan diterima, catat penerbit, edisi, tanggal akses, URL primer dan halaman. Hubungkan tiap kewajiban dengan issue, kriteria penerimaan, bukti aktual, peninjau dan status. Bila dua pengumuman bertentangan, simpan keduanya dan minta penjelasan penyelenggara. Jangan mengarang bobot atau menjanjikan kepatuhan.

## Alur demonstrasi yang dapat dilatih

**Pertanyaan utama.** Jika harga bahan naik, apakah menaikkan harga jual cukup untuk mempertahankan uang belanja minggu depan?

| Adegan | Yang dilakukan tim | Bukti yang diperlihatkan |
|---|---|---|
| 1 · Masalah | Mulai dengan kas Rp1.000.000, biaya tetap Rp100.000 dan cadangan Rp1.230.000 | Pemilik dapat menjelaskan mengapa uang akhir berbeda dari laba |
| 2 · Hubungan data | Buka bahan dan produk, tunjukkan apa yang terjadi jika berat karung tidak diketahui | A1–A2. Acuan Rp1.300.000 dan permintaan melengkapi satuan |
| 3 · Risiko | Perlihatkan satu penawaran berlaku dan satu kutipan lama | B1–B2. Dampak Rp100.000 dan kekurangan Rp30.000 punya pembanding berbeda |
| 4 · Percobaan | Ubah harga jual ke Rp10.500. Turunkan 100 menjadi 90 porsi. Ganti jumlah bahan yang dibeli | C1–C2. Rp1.250.000, Rp1.215.000 dan Rp1.145.000 bisa dijelaskan tanpa model |
| 5 · Pilihan agen | Tetapkan batas aman pada kedua volume. Perlihatkan alat yang dipilih dan alasan semua opsi gagal | D1. Agen tidak boleh diam-diam menurunkan cadangan. Saat model mati, pemilik tetap melihat perbandingan |
| 6 · Kendali pemilik | Tolak satu rencana. Buat percobaan baru untuk syarat yang dipilih pemilik dan simpan satu kali | D2. Persetujuan ganda tidak menggandakan tindakan. Tidak ada pembayaran atau pesanan sungguhan |
| 7 · Jika waktu cukup | Bandingkan realisasi lalu koreksi, atau tunjukkan cabang yang kehabisan bumbu | E1–E2 atau M2. Jelaskan apa yang belum diimplementasikan dan risiko salah tafsir |

Gunakan [PLD](../PLD.md) sebagai lembar hitung, [referensi harga](../references/harga.md) untuk menjelaskan sumber dan [protokol pengujian](../testing/README.md) untuk membedakan data rekaan dari pekerjaan sistem. Ketika aplikasi belum tersedia, adegan ini hanya latihan menggunakan dokumen.

## Pembagian latihan dan kemungkinan gangguan

- Ivano menjaga alur, memeriksa ketentuan acara, mengumpulkan bukti dan memutuskan kesiapan bersama peninjau. Tiga pengembang bergantian memperagakan tampilan, membuktikan hitungan dan menguji pemulihan. Lihat [kompetensi dan serah terima](../development/README.md).
- Jika internet atau model tidak tersedia, tunjukkan alur manual. Tandai rekaman sebagai rekaman dan data rekaan sebagai contoh. Jangan menyebut jawaban rekaman sebagai hasil layanan langsung.
- Jika portal harga tidak tersedia, perlihatkan tanggal bukti terakhir dan minta masukan pemasok. Jika data usaha nyata diwajibkan, tunggu izin dan siapkan versi tersamarkan sebelum pengujian.
- Bila juri butuh akses, siapkan lingkungan terpisah dengan masa berlaku terbatas. Jangan menerbitkan kredensial atau memberi akses admin. Uji dari perangkat tanpa sesi tim.

## Pemeriksaan sebelum pengiriman

1. Kaitkan [integrasi akhir](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/62), [akurasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/63), [evaluasi agen](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/64) dan [alur ujung ke ujung](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/65) dengan revisi yang diperagakan.
2. Periksa performa, biaya, izin data dan hak penggunaan setiap aset. Selesaikan konflik persyaratan akses repo sebelum membuka akses.
3. Uji [rilis](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/68) dan jalan cadangan. Periksa tautan, resolusi, suara dan teks video pada perangkat selain pembuat.
4. Untuk [pengumpulan](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/69), cocokkan daftar berkas dan identitas proyek dengan formulir. Simpan versi terkirim dan bukti penerimaan. Bedakan sudah disiapkan, sudah dikirim dan sudah diterima.
