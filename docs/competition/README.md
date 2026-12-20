# Tech League GDGoC IPB 2026/27 · Software Development

Acuan yang diperiksa 20 Desember 2026 ialah *Guidebook Software Development*, GDG on Campus IPB University, 29 halaman. SHA-256 salinan acuan `2084fcd24644bdbbaafe5bf9520a3e2c25b54701e23216994de68a757139060b`. Nomor halaman di bawah merujuk salinan tersebut. Periksa perubahan jadwal di [Dashboard Peserta](https://league.gdgocipb.com) dan kanal resmi sebelum mengirim. Jam server dasbor berlaku. Tabel bukti di bawah belum menyatakan ARSA lolos.

## Batas yang memengaruhi produk

- **Hal. 7, 15, 28.** Aplikasi web interaktif harus menjalankan agen yang memecah tujuan menjadi langkah, memilih dan memanggil alat nyata, menyesuaikan langkah dengan hasil, lalu meminta persetujuan manusia sebelum keputusan kritis permanen. Model melalui API diperbolehkan. Teks jawaban saja belum memenuhi syarat.
- **Hal. 17.** Repositori GitHub atau GitLab wajib publik. README mencakup identitas, fitur, teknologi, prasyarat, variabel lingkungan, cara memulai, contoh penggunaan, akses demo serta lisensi dan kredit. Juri harus bisa mencoba aplikasi yang sudah di-host sejak tahap penyisihan. Isolasi ruang demo dan jangan menyertakan kunci model atau akun internal.
- **Hal. 8, 21.** Sesudah tenggat penyisihan, bekukan kode, arsitektur dan fitur inti. Simpan identitas commit, artefak, konfigurasi nonrahasia dan video yang sama. Pemeliharaan terbatas mencakup restart, rilis ulang commit yang sama, perpanjangan hosting, pengisian kuota atau pembaruan kunci, pengelolaan akun demo sintetis dan perekaman ulang versi beku. Jangan mengganti commit diam-diam saat gangguan.
- **Hal. 11–13, 20, 25.** Tim terdiri dari 2–4 pelajar atau mahasiswa aktif yang memenuhi syarat dengan satu ketua. Mentor hanya memberi arahan. Tim bertanggung jawab atas rancangan, logika, kode dan presentasi. Deklarasikan bantuan AI pada surat orisinalitas beserta pemakaian aktualnya. Sebutkan proyek terdahulu di proposal dan surat, pastikan belum pernah menang, dan tunjukkan pengembangan agen selama 7 Desember 2026–6 Januari 2027. Atribusikan aset dan pustaka. Gunakan bahasa Indonesia serta cetak miring untuk istilah asing di karya. Gunakan data rekaan atau terbuka berlisensi untuk demo. Bukti persetujuan tertulis atas data pribadi nyata harus tetap privat.
- **Hal. 12.** Hak cipta tetap pada tim. Penyelenggara dapat memublikasikan karya untuk dokumentasi dan promosi nonkomersial dengan kredit. Kewajiban repo publik perlu dipertimbangkan bersama [ketentuan penggunaan](../../LICENSE).

## Kalender yang harus diawasi ketua

| Waktu WIB | Tindakan | Halaman |
|---|---|---|
| 7–9 Desember 2026, lalu 10 Desember–4 Januari 2027 | Pendaftaran awal dan reguler. Verifikasi susunan tim serta bukti pendaftaran sebelum ditutup | 5, 11, 14 |
| Sebelum 6 Januari 2027 pukul 23.59 | Unggah tiga dokumen dan tiga tautan melalui dasbor. Unggahan terkunci otomatis. Simpan tanda terima | 5, 8, 15 |
| 7–10 Januari, lalu 11 Januari | Seleksi dan pengumuman lima finalis. Bila lolos, konfirmasi sebelum batas 11 Januari pukul 23.59 | 5, 8 |
| 12 Januari, lalu sebelum 16 Januari pukul 23.59 | Ikuti pengarahan dan unggah bahan presentasi melalui dasbor | 8, 21 |
| 17 Januari | Final daring. Presentasi dan demo 10 menit, tanya jawab 10 menit. Siapkan video cadangan versi beku | 9, 22 |
| 11–19 Januari sampai pukul 23.59 | Pertahankan akses aplikasi, video dan pratinjau QR selama pemungutan suara. Uji tanpa akun tim | 9, 17–18, 21 |
| 20 Januari dan 30 Januari | Pengumuman juara dan penghargaan. Tim dianjurkan menjaga layanan untuk pameran | 5, 10, 21 |

## Enam kiriman penyisihan

Gunakan awalan nama berkas `SoftDev_Nama Tim_Nama Ketua Tim_` dengan nama aktual. Periksa tiap tautan di jendela privat dan koneksi berbeda. Tautan berizin internal tidak cukup.

| Kiriman | Kriteria pemeriksaan | Bukti ARSA yang masih harus dikumpulkan |
|---|---|---|
| Proposal · hal. 16 | Akhiran Proposal, PDF maksimal 10 MB, A4 tegak, margin kiri 4 cm dan lainnya 3 cm, Times New Roman 14 judul dan 12 isi, spasi 1,5 rata kiri kanan | [Sampul resmi](https://ipb.link/cover-proposal-tech-league), isi maksimal 10 halaman, pustaka IEEE maksimal 1 halaman dan lampiran maksimal 5 halaman |
| Poster · hal. 18 | Akhiran Poster, JPG atau PNG, maksimal 5 MB, tegak 1080 × 1350, rasio 4:5 | Nama tim, judul, arsitektur atau fitur utama, UI nyata dan QR pratinjau terbuka tanpa login. Pindai dari ponsel lain |
| Surat · hal. 19–20 | Akhiran Orisinalitas, PDF maksimal 2 MB. Gunakan [templat resmi](https://ipb.link/orisinalitas-tech-league) | Ketua memeriksa nama, nomor peserta didik, tanggal, meterai, tanda tangan dan deklarasi. Jangan unggah surat ke GitHub |
| Repositori · hal. 17 | [Repo publik](https://github.com/IvanoWisnuBudiLaras/ARSA) dengan sembilan unsur README | Ulangi instalasi pada checkout bersih dan pastikan versi sesuai video. Periksa rahasia di riwayat |
| Aplikasi · hal. 17 | URL aktif tanpa hambatan otorisasi atau sertakan akun demo terbatas | Uji masuk, data contoh terisolasi, aksi agen dan persetujuan dari perangkat juri. Belum ada URL terverifikasi dalam dokumen ini |
| Video · hal. 18 | 90–180 detik, minimal 720p, satu pengambilan berkelanjutan, YouTube tidak publik atau Drive dengan akses siapa pun bertautan | Perlihatkan alur inti, eksekusi alat nyata dan persetujuan manusia secara berurutan. Jangan potong kesalahan. Versi harus sama dengan deployment dan repo |

**Urutan proposal.** Sampul, masalah beserta bukti lapangan dan sasaran, solusi dengan 3–5 fitur serta pembeda, rancangan teknis, rencana kerja, dampak dan keberlanjutan, kesimpulan serta saran, pustaka, lampiran. Sertakan diagram komponen, alur pengguna dan agen, model, alat, versi dependensi dan peran tim. Lampiran wajib berisi 3–6 tangkapan layar aplikasi berjalan dengan keterangan satu baris. Blok kode opsional maksimal 10 baris per blok, Courier New 10 pt. Jangan memindah narasi isi ke lampiran.

## Rubrik dan bukti

| Penyisihan · hal. 23 | Bobot | Yang perlu ditunjukkan |
|---|---:|---|
| Agen dan kendali manusia | 25% | Jejak pemanggilan alat, penyesuaian setelah perubahan volume, penolakan dan persetujuan |
| Fungsi dan kualitas teknis | 20% | Alur pada aplikasi aktif, stabilitas dan instruksi yang bisa diulang |
| Masalah dan nilai solusi | 20% | Satu pelanggan utama, bukti masalah dan perbandingan dengan cara kerja sekarang |
| Arsitektur dan rekayasa | 15% | Diagram, pilihan teknologi, kontrak dan biaya penggunaan model |
| Antarmuka dan poster | 10% | Pengguna memahami selisih uang, layar konsisten dan QR dapat dibuka |
| Dampak dan keberlanjutan | 10% | Hasil pengukuran pengguna serta rencana sesudah lomba |

Final (hal. 21–24) menilai demo langsung dan agen 30%, penguasaan teknis dan tanya jawab 25%, fungsi dan stabilitas 20%, presentasi dan materi 15%, UI dan kesiapan pengguna 10%. Akhiran berkas PitchDeck, PDF maksimal 20 MB dan 15 slide di luar sampul serta lampiran. Sertakan dependensi, lisensi dan deklarasi bantuan AI. Hanya anggota terdaftar yang mempresentasikan. Bila demo terganggu, waktu pemulihan maksimal dua menit dengan penghitung waktu tetap berjalan. Kemudian beralih ke rekaman cadangan.

Jika unggahan bermasalah, laporkan segera sebelum tenggat melalui Bantuan di dasbor dan narahubung resmi dengan bukti tersamarkan (hal. 26, 28–29). Pengiriman lewat pesan tidak menggantikan dasbor. Simpan bukti pengiriman secara privat.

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
- Untuk akses juri, siapkan lingkungan terpisah dengan masa berlaku terbatas. Jangan menerbitkan kredensial atau memberi akses admin. Uji dari perangkat tanpa sesi tim.

## Pemeriksaan sebelum pengiriman

1. Kaitkan [integrasi akhir](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/62), [akurasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/63), [evaluasi agen](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/64) dan [alur ujung ke ujung](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/65) dengan revisi yang diperagakan.
2. Periksa performa, biaya, izin data dan hak penggunaan setiap aset. Buka repositori publik tanpa sesi tim dan periksa kembali bahwa tidak ada rahasia atau data pribadi.
3. Uji [rilis](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/68) dan jalan cadangan. Periksa tautan, resolusi, suara dan teks video pada perangkat selain pembuat.
4. Untuk [pengumpulan](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/69), cocokkan daftar berkas dan identitas proyek dengan formulir. Simpan versi terkirim dan bukti penerimaan. Bedakan sudah disiapkan, sudah dikirim dan sudah diterima.
