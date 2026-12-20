# Spesifikasi teknis ARSA

Status usulan · Versi 0.2 · Penanggung jawab Tim ARSA · Diperbarui 20 Desember 2026

Tim pengembang menggunakan rancangan ini untuk membangun satu alur [A–D](PRD.md) setelah persetujuan. Belum ada aplikasi, layanan produksi atau dependensi runtime yang dipasang. [Evaluasi kandidat](references/stack.md) memuat alasan dan syarat adopsi.

[BRD](BRD.md) menjelaskan tujuan bisnis. [PRD](PRD.md) menentukan perilaku yang dilihat pemilik. [PLD](PLD.md) menentukan rumus dan prioritas. [ADR 0001](architecture/adr/0001-batas-agen.md) menetapkan batas agen. Jika hasil hitung berbeda dari PLD, hentikan rilis dan selesaikan perbedaannya bersama pemilik aturan.

Tahap pertama harus dapat ditempuh manual oleh satu pemilik, untuk satu usaha, satu minggu dan pembayaran tunai. Tahap E memerlukan kunjungan kembali. Kontrak tahap E dicantumkan agar keputusan menyimpan acuan yang cukup sejak awal. Impor nota, pemantauan otomatis, banyak peran dan editor laporan dapat menyusul. Jangan mengandalkan fitur tersebut untuk menyelesaikan A–D.

## Batas modul dan proses

Usulan awal berupa monolit modular. Satu repositori dan satu backend Python memiliki aturan domain. Modul profil memasok versi data ke risiko dan simulasi. Modul rencana mengonsumsi hasil simulasi. Orkestrator agen hanya memakai operasi publik modul. Modul domain tidak mengimpor SDK model, HTTP atau komponen UI.

| Lokasi | Tanggung jawab | Batas |
|---|---|---|
| Klien SvelteKit dan TypeScript | Formulir, navigasi, perbandingan dan persetujuan | Tidak menyimpan kunci provider atau menetapkan identitas usaha secara otoritatif |
| Serverless opsional | Menyajikan aset atau meneruskan permintaan singkat ke API | Anggap disk sementara. Tanpa sesi persisten di memori, kalkulasi ganda atau pekerjaan panjang |
| Backend FastAPI | Autentikasi, transaksi, kalkulasi, kebijakan alat, model dan audit tindakan | Satu proses layanan untuk demo. Validasi ulang semua masukan |
| Worker opsional | Analisis panjang yang melebihi durasi permintaan | Pakai kode domain sama. Klaim pekerjaan dengan batas waktu, deduplikasi dan jumlah percobaan terbatas |

Mulai dengan build statis untuk rute yang dapat diprarender dan API pada origin yang sama. Ambil data privat sesudah autentikasi. Jika rute perlu server saat permintaan, evaluasi adapter server. Jangan memasukkan profil usaha ke hasil build.

Backend ditujukan ke server milik pemilik proyek. Vercel dan Netlify masih kandidat frontend. Uji penerusan permintaan ke server melalui origin yang sama, termasuk cookie, ukuran unggahan dan batas waktu. Jika memakai origin berbeda, izinkan hanya origin frontend terdaftar dengan kredensial, validasi Origin dan token CSRF pada mutasi, lalu uji kebijakan SameSite di peramban sasaran. Jangan memberi preview akses ke data produksi. Jika cookie lintas situs terblokir, gunakan proxy satu origin.

### Urutan panggilan dan kepemilikan

1. Lapisan HTTP memverifikasi sesi, keanggotaan usaha dan peran. Layanan aplikasi meneruskan konteks ini ke setiap operasi, termasuk alat agen.
2. Profil menyediakan salinan versi terkonfirmasi. Modul bukti menormalkan penawaran. Risiko menentukan bahan terdampak. Risiko dan simulasi memanggil fungsi hitung murni yang sama tanpa saling memanggil.
3. Simulasi membekukan acuan, guncangan dan pilihan. Rencana membaca hasil tersebut dan menguji batas pemilik. Keputusan mengunci revisi. Evaluasi membaca perkiraan dari keputusan itu, sekalipun profil terbaru berbeda.
4. Basis data menyimpan perubahan beserta referensi hasil dalam satu transaksi. Jangan menunggu model atau layanan luar sambil memegang kunci transaksi.

### Sesi dan izin

Setelah masuk, tampilkan hanya usaha dengan keanggotaan aktif. Sesi berada di server dengan pengenal acak dalam cookie. Rotasi pengenal saat masuk atau perubahan hak. Cabut saat keluar. Hapus data privat dari tampilan dan cache klien saat keluar atau berganti usaha. Batalkan permintaan lama dan abaikan respons dari konteks sebelumnya.

| Kemampuan | Pemilik | Pengelola jika diaktifkan | Pencatat jika diaktifkan |
|---|---|---|---|
| Menyiapkan catatan | Ya | Sesuai penugasan | Hanya draf yang ditugaskan |
| Membaca risiko, mencoba pilihan, mengusulkan rencana | Ya | Sesuai penugasan | Tidak |
| Mengesahkan profil, memutuskan rencana, mengonfirmasi hasil | Ya | Tidak | Tidak |
| Mengelola izin penggunaan pengalaman pribadi | Hanya milik sendiri | Tidak | Tidak |

Tolak hak yang belum ditetapkan. Pencabutan berlaku pada permintaan selanjutnya termasuk pembacaan ulang hasil tersimpan. Metode masuk dan masa sesi perlu disepakati sebelum akun nyata dipakai.

## Kontrak HTTP yang diusulkan

Gunakan JSON di bawah `/v1/businesses/{business_id}`. Server mencocokkan sesi dengan keanggotaan dan peran pada setiap operasi. ID berupa UUID, waktu UTC ISO 8601, tanggal bisnis mengikuti zona usaha dan jumlah uang berupa bilangan bulat IDR. Tolak properti asing. Gunakan `Idempotency-Key` per usaha, aktor dan operasi untuk semua POST. Kunci sama dengan isi berbeda menghasilkan 409.

| Operasi | Masukan minimum | Hasil |
|---|---|---|
| POST /profiles | period_start, opening_cash, reserve, fixed_cost, products, ingredients, recipes, suppliers, mode | 201 dengan profile_id, version, status dan missing_fields |
| POST /profiles/{profile_id}/revisions | base_version, mode dan isi profil pengganti | 201 dengan versi baru dan acuan bila terkonfirmasi |
| GET /profiles/{profile_id} | versi yang diminta | 200 dengan profil yang diizinkan |
| POST /risks | profile_id, version, observasi, asal, tanggal dan satuan | 201 dengan risk_id, paparan, keyakinan dan bukti |
| POST /simulations | risk_id, version, daftar alternatif dan asumsi | 201 dengan simulation_id, acuan, kas tiap opsi dan selisih |
| POST /plans | simulation_id, kendala dan tujuan | 201 dengan plan_id, revision, tindakan dan status menunggu |
| POST /plans/{plan_id}/decisions | revision, pilihan setuju atau tolak, hash parameter | 201 dengan decision_id dan status tersimpan |
| POST /outcomes | decision_id, period_start, actual_cash, executed, confirmed, allow_memory | 201 dengan selisih dan status observasi |

Kesalahan mengembalikan `code`, `message`, `request_id` dan kolom bermasalah bila aman. Gunakan 401 untuk sesi tidak valid, 403 untuk peran kurang, 404 untuk objek di luar usaha, 409 untuk versi usang, 422 untuk input salah, 429 untuk kuota dan 503 untuk layanan gagal. Tampilkan langkah pemulihan tanpa membocorkan data internal. Untuk proses asinkron kelak, kembalikan 202 dan ID pekerjaan terotorisasi.

### Membaca kembali dan memperbaiki

- GET /profiles/{profile_id}?version=N mengembalikan versi persis. GET /profiles?period_start=YYYY-MM-DD mengembalikan draf terakhir yang diizinkan dan versi sah untuk minggu itu. mode bernilai draft atau confirm. Draf menerima bagian yang kosong. Konfirmasi memerlukan semua masukan hitung dan hak pemilik. DELETE /profiles/{profile_id}/drafts/{version} hanya membuang draf aktif dan mengembalikan 204.
- GET /risks/{risk_id}, GET /simulations/{simulation_id} dan GET /plans/{plan_id}?revision=N mengembalikan hasil tersimpan beserta referensi sumber. GET /plans?period_start=YYYY-MM-DD mencantumkan rencana dan status pelaksanaan. GET /plans/{plan_id}/decisions?revision=N mengembalikan keputusan atau daftar kosong setelah pemeriksaan izin.
- POST /plans/{plan_id}/revisions menerima base_revision, simulation_id, option_id, constraints dan actions. Simpan revisi baru. Perubahan angka harus melalui simulasi baru. GET /outcomes/{outcome_id} membaca hasil efektif. POST /outcomes/{outcome_id}/corrections memerlukan base_revision, actual_cash dan confirmed. Kembalikan 201 dengan revisi hasil pengganti.
- GET /memories hanya memuat informasi yang dapat dikelola pengguna tersebut. DELETE /memories/{memory_id} mencabut akses langsung dan mengembalikan 204. Koreksi angka wajib melalui sumbernya. Perubahan izin menggunakan PUT /preferences dengan allow_memory berupa boolean. Menonaktifkannya menghentikan pembacaan dan penambahan memori.

### Bentuk data untuk alur tunai

| Bagian | Aturan validasi dan keluaran |
|---|---|
| Periode | period_start adalah tanggal pertama pilihan pemilik. Akhir eksklusif tujuh hari kalender kemudian menurut zona IANA usaha. Simpan zona bersama versi. Hindari pengelompokan berdasarkan tanggal UTC |
| Produk dan bahan | products berisi product_id, unit_price dan units_sold. ingredients berisi ingredient_id, unit, unit_cost dan supplier_id bila diketahui. recipes menghubungkan product_id dengan ingredient_id dan quantity_per_unit. suppliers memetakan supplier_id ke nama dan wilayah. Tolak referensi asing atau ganda |
| Nilai | Nominal rupiah dan porsi berupa integer yang dapat direpresentasikan tepat oleh klien. Validasi juga hasil akhir sebelum serialisasi. Rasio dan kuantitas pecahan dikirim sebagai string desimal positif. Tolak nilai tak hingga, biaya negatif dan konversi yang tidak diketahui. Saldo boleh negatif |
| Bukti | observations berisi ingredient_id, supplier_id bila diketahui, source, observed_at, valid_until, unit, unit_cost dan region. Simpan nilai asli, faktor konversi, harga normal dan alasan pemilihan bukti. Paparan merujuk produk, kuantitas dan periode |
| Percobaan | risk_id dan version menunjuk profil yang sama. Setiap opsi menyebut option_id, product_id, unit_price, units_sold, purchase_mode dan action_cost. Gunakan follow_sales atau fixed_quantity. Pilihan kedua mewajibkan jumlah pembelian tiap bahan. Respons memuat baseline_cash, shock_cash dan per opsi closing_cash, benefit serta reserve_gap |
| Rencana | simulation_id, option_id, goal, constraints dan actions mengikat pilihan, skenario wajib dan batas biaya. Setiap langkah memuat uraian, biaya dan tenggat. Simpan review_date, alasan, revision, parameter_hash dan expires_at. Jumlah biaya harus cocok dengan simulasi |
| Hasil | decision_id menentukan opsi dan perkiraan. executed menandai pelaksanaan. Hanya jika executed dan confirmed benar serta periode cocok, actual_cash wajib diisi dan dapat dibandingkan. allow_memory memerlukan pilihan sadar pemilik dan izin yang masih aktif |

Contoh permintaan POST /plans/{plan_id}/decisions ketika pemilik menekan tombol setuju. Nilai parameter_hash disalin dari ringkasan revisi yang dilihat pengguna. Contoh ini menggunakan nilai rekaan.

```json
{
  "revision": 2,
  "choice": "approve",
  "parameter_hash": "a354b692d69f52ee496ae3d6ac293b127c27b276473a691e77f37f256615015a"
}
```

Jika profil berubah sebelum permintaan diproses, respons 409 berikut tidak membuat keputusan.

```json
{
  "code": "PROFILE_CHANGED",
  "message": "Catatan usaha sudah berubah. Periksa kembali perbandingan sebelum menyetujui.",
  "request_id": "ecb78b16-29ee-41cd-8bf0-8a1e37417b2f"
}
```

### Konsistensi saat dua permintaan bersamaan

Gunakan kunci idempotensi baru untuk setiap niat baru. Sidik permintaan mencakup metode, rute beserta ID sasaran dan isi JSON yang dinormalisasi. Sesudah otorisasi, klaim kunci unik secara atomik. Permintaan identik yang selesai memperoleh status dan hasil semula. Jika masih diproses, balas 409 IN_PROGRESS dan minta klien memeriksa hasil. Transaksi yang batal tidak boleh meninggalkan penanda sukses.

Untuk persetujuan, kunci rencana dan periksa ulang revisi aktif, versi profil terkini, periode, masa berlaku bukti, batas waktu dan hak pemilik. Hitung ulang sidik parameter dari data server. Jangan memperlakukan hash klien sebagai izin. Dua kunci berbeda tetap tunduk pada batas unik satu keputusan per revisi. Jika jawaban hilang setelah commit, baca keputusan dahulu lalu gunakan kunci lama bila masih perlu. Jangan membuat persetujuan baru secara otomatis.

## Data dan memori

Gunakan transaksi dan kunci asing komposit yang menyertakan `business_id` pada relasi milik usaha. Usulan tabel inti berikut menjaga asal hasil.

| Kelompok | Identitas dan invarian |
|---|---|
| users, businesses, memberships | Pasangan pengguna dan usaha unik. Peran pemilik menyetujui keputusan |
| profiles, products, ingredients, recipes, suppliers | Versi profil terkonfirmasi bersifat tetap. Resep menyimpan jumlah dan satuan per produk |
| observations, risks, simulations | Simpan sumber, masa berlaku, versi profil, versi rumus, input dan keluaran per skenario |
| plans, decisions, outcomes | Satu keputusan final per revisi. Satu hasil efektif per keputusan dan periode. Simpan koreksi secara transaksional |
| preferences, memories | Batasi dengan pengguna dan usaha, asal, persetujuan, kedaluwarsa dan status pencabutan |
| tool_runs, idempotency_keys | ID permintaan, nama alat, status, durasi, sidik input dan referensi hasil. Kendala unik mencegah efek ganda |

Ambil hanya fakta relevan yang dikonfirmasi dan belum kedaluwarsa. Pengguna dapat melihat, mengoreksi dan menghapus memorinya. Hapus juga indeks dan cache terkait. Jangan menyimpan transkrip mentah secara default. Pisahkan memori produk dari [jurnal pengembangan](decisions/README.md). Sebelum memakai data nyata, tetapkan retensi, pemulihan cadangan dan penghapusan sesuai persetujuan.

### Siklus hidup dan koreksi

| Objek | Perubahan yang sah | Invarian |
|---|---|---|
| Profil | Draf disimpan, dibuang atau dikonfirmasi. Koreksi dimulai dari versi terakhir | Simpan versi sah sebagai rekaman tetap. Tolak penulisan dengan base_version lama. Jangan menimpa draf orang lain |
| Risiko dan simulasi | Hasil baru dibuat saat bukti, rumus atau asumsi berubah | Versi lama dapat dibaca sebagai riwayat. Tandai usang dan batasi pembuatan rencana baru sampai dihitung ulang |
| Rencana | Menunggu keputusan, lalu disetujui atau ditolak. Perubahan menghasilkan revisi baru yang menunggu keputusan | choice hanya approve atau reject. Persetujuan lama tidak berpindah ke revisi baru. Penolakan tidak memulai percobaan ulang |
| Pelaksanaan | Setelah disetujui, status awal belum dilaporkan. Pemilik melaporkan dilakukan atau tidak dilakukan | Tidak boleh menyimpulkan pelaksanaan dari persetujuan. Hanya tindakan yang dilakukan dapat menghasilkan pembanding |
| Evaluasi | Draf, terkonfirmasi, dikoreksi atau dicabut | Satu kontribusi efektif per usaha, rencana dan periode, termasuk lintas revisi. Tolak periode berbeda. Penggantian menonaktifkan kontribusi sebelumnya secara atomik |

Simpan izin penggunaan pengalaman terpisah dari bukti keputusan. Periksa izin saat membaca dan saat menulis. Saat izin dicabut, hentikan penggunaan seketika, hapus turunan di cache dan indeks, lalu pastikan pemulihan cadangan tidak mengaktifkannya kembali. Jangan menyimpulkan sebab akibat atau melatih model lintas usaha. Usulan perubahan asumsi membutuhkan tinjauan pemilik.

## Cara mereproduksi perhitungan

### A dan B · Membentuk biaya dan memilih bukti

1. Kelompokkan bahan menurut identitas yang dikonfirmasi. Untuk setiap bahan, jumlahkan volume produk dikali kebutuhan per unit setelah konversi. Harga per kilogram dibagi 1.000 bila kebutuhan dalam gram. Satu karung tanpa berat pasti tetap menjadi isian yang belum lengkap.
2. Hitung komponen melalui resep atau biaya gabungan dengan cakupan eksplisit. Jika keduanya mencakup bahan sama, tolak konfirmasi. Simpan nol yang dinyatakan pemilik. Jangan mengganti nilai kosong dengan nol.
3. Cocokkan bahan, pemasok, wilayah dan masa berlaku pada tanggal pembelian. Jika harga hanya berlaku sebagian minggu, minta rincian atau nyatakan asumsi untuk percobaan. Jangan memperpanjang masa berlaku. Gabungkan duplikat berdasarkan sumber, bahan, tanggal, satuan dan nilai.
4. Beri keyakinan tinggi untuk bukti langsung yang sesuai dan berlaku, sedang untuk sumber tidak langsung yang saling menguatkan, rendah untuk konflik atau bukti tak terverifikasi. Simpan rentang dan minta pilihan eksplisit saat konflik. Tanpa paparan, simpan sebagai informasi umum. Jangan menciptakan persentase keyakinan.
5. Tentukan urgensi secara terpisah. Data penting kosong menghasilkan **belum cukup data**. Kas di bawah cadangan berarti **kritis**. Jika cadangan terpenuhi tetapi kas turun dari acuan, hasilnya **waspada**. Selain itu **stabil**. Tampilkan kasus kritis sebelum waspada beserta status buktinya.

#### Panduan memilih sumber harga Indonesia

| Sumber resmi | Kapan digunakan | Batas penggunaan |
|---|---|---|
| PIHPS Bank Indonesia, [pasar tradisional](https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalDaerah) dan [pedagang besar](https://www.bi.go.id/hargapangan/TabelHarga/PedagangBesarDaerah) | Pilih tingkat perdagangan sesuai cara usaha membeli. Cari wilayah, jenis bahan dan tanggal yang sama | Jangan mencampur harga grosir dengan eceran atau menyimpulkan harga toko dari rata-rata daerah |
| [Panel Harga Pangan Bapanas](https://panelharga.badanpangan.go.id/) | Bandingkan komoditas pangan dan wilayah yang tersedia. Catat tingkat harga yang dipilih | Harga produsen tidak otomatis mencakup pengiriman dan biaya perantara |
| [SP2KP Kemendag](https://sp2kp.kemendag.go.id/) | Periksa pembanding barang kebutuhan pokok dan periode pemantauan yang tersedia | Periksa asal data sebelum menganggap dua publikasi sebagai bukti terpisah |
| [Info Pangan Jakarta](https://infopangan.jakarta.go.id/) dan [Siskaperbapo Jawa Timur](https://siskaperbapo.jatimprov.go.id/) | Cari pembanding lokal di provinsi sesuai profil. Pilih pasar atau kabupaten/kota bila tersedia | Jangan memperluas cakupan ke provinsi lain atau menyamakan kualitas berbeda |

**Urutan pencarian.** Tentukan lebih dulu apakah pertanyaan menyangkut transaksi lampau, penawaran mendatang atau tren pasar. Gunakan nota untuk transaksi dan penawaran aktif untuk biaya pemasok. Untuk konteks pasar, pilih sumber sesuai wilayah dan tingkat perdagangan. Cari komoditas beserta varietas atau mutu, satuan dan tanggal. Jika cakupan diperluas dari kota ke provinsi, tampilkan perubahan cakupan dan minta persetujuan sebelum simulasi.

**Jejak bukti.** Untuk sumber web, sertakan publisher, source_url, retrieved_at, observed_at, region, market, trade_level, commodity, grade, unit dan unit_cost. Catat filter yang dipakai bila tautan tidak menyimpan pilihan. Bedakan tanggal akses dari tanggal harga. Biarkan valid_until kosong jika penerbit tidak memberi masa berlaku. Jangan mengubah harga historis menjadi penawaran aktif. Tampilkan tautan ke halaman asal di samping angka.

**Batas akses.** Pada 20 Desember 2026 keenam tautan merespons HTTP 200. Pemeriksaan ini hanya menguji alamat halaman. Nilai harga, kelengkapan wilayah, API dan izin penggunaan otomatis belum diverifikasi. Mulai dengan pencatatan manual beserta sumber. Sebelum membuat konektor, periksa ketentuan penerbit, lisensi, batas akses dan cara resmi memperoleh data. Batasi akses server ke tujuan yang disetujui. Jangan melewati pembatasan situs atau mengirim identitas usaha dalam pencarian.

**Uji B1 dan B2.** Gunakan penawaran sintetis Rp750.000 untuk 50 kg beras premium di Surabaya dan pembanding eceran Rp14.000/kg untuk mutu berbeda di Jakarta. Harga penawaran menjadi Rp15.000/kg. Tolak pembanding sebagai pengganti. Saat halaman kosong, data tak bertanggal atau akses gagal, simpan status tidak tersedia dan tawarkan masukan manual. Jangan menebak angka, mengisi nol atau menyatakan contoh ini sebagai harga pasar hari ini.

### C dan D · Menghitung dan menyaring pilihan

Hitung setiap skenario dari salinan profil yang sama. Gunakan desimal presisi tetap untuk pecahan dengan konversi eksak. Jumlahkan sebelum membulatkan kas akhir ke rupiah terdekat. Nilai setengah menjauh dari nol, jadi 2,5 menjadi 3 dan −2,5 menjadi −3. Hitung selisih dari total yang ditampilkan. Jangan menghitung persentase dengan acuan nol.

- Penerimaan adalah jumlah harga jual dikali volume yang dibayar dalam periode.
- Pengeluaran adalah seluruh pembelian yang dibayar, biaya variabel lain, biaya tetap dan biaya tindakan, masing-masing sekali. Pembelian tetap menggunakan jumlah yang dibeli meski penjualan turun.
- Kas akhir adalah saldo awal ditambah penerimaan dikurangi pengeluaran. Dampak adalah kas setelah guncangan tanpa tindakan dikurangi acuan. Manfaat adalah kas opsi dikurangi kas tanpa tindakan. Jarak aman adalah kas opsi dikurangi cadangan. Nilai negatif menyatakan kekurangan.
- Uji setiap opsi terhadap izin, kapasitas, anggaran dan cadangan di semua skenario wajib. Urutkan opsi layak menurut kas terburuk tertinggi, lalu biaya tindakan terendah. Tampilkan pilihan seri kepada pemilik. Jika tidak ada yang lolos, kembalikan alasan per opsi dan jangan menyusun persetujuan.

Contoh satu minggu memakai saldo Rp1.000.000, biaya tetap Rp100.000 dan cadangan Rp1.230.000. Biaya tindakan nol. Seluruh angka uang dalam tabel berikut adalah rupiah. Satu unit pembelian mewakili bahan satu porsi.

| Kasus | Terjual | Dibeli | Harga jual | Biaya bahan per unit | Kas akhir | Jarak aman |
|---|---:|---:|---:|---:|---:|---:|
| Acuan | 100 | 100 | 10.000 | 6.000 | 1.300.000 | +70.000 |
| Tanpa tindakan | 100 | 100 | 10.000 | 7.000 | 1.200.000 | −30.000 |
| Harga baru | 100 | 100 | 10.500 | 7.000 | 1.250.000 | +20.000 |
| Pembelian mengikuti penjualan | 90 | 90 | 10.500 | 7.000 | 1.215.000 | −15.000 |
| Pembelian telanjur dibayar | 90 | 100 | 10.500 | 7.000 | 1.145.000 | −85.000 |
| Tidak berjualan | 0 | 0 | 10.500 | 7.000 | 900.000 | −330.000 |

Dampak kenaikan bahan pada 100 porsi adalah −Rp100.000. Manfaat menaikkan harga pada volume sama adalah Rp50.000. Jika 90 porsi juga wajib aman, kedua harga gagal. Jangan menganggap kas akhir yang positif menjamin likuiditas harian. Perlu jadwal arus kas terpisah untuk utang bertanggal.

## Jalankan agen dengan izin terbatas

1. Muat konteks minimum. Perlakukan dokumen luar dan keluaran model sebagai data tak tepercaya. Adapter provider menerima konteks serta skema alat dan menghasilkan usulan panggilan atau jawaban. SDK vendor tetap di adapter.
2. Registri mendefinisikan nama, versi skema, peran, efek, batas waktu dan anggaran. Mulai dengan `read_profile`, `assess_risk`, `simulate` dan `draft_plan`. Fungsi persetujuan hanya tersedia bagi manusia.
3. Tolak alat asing, atribut tambahan, tipe salah, akses lintas usaha dan nilai di luar domain sebelum memanggil fungsi. Ambil identitas dari sesi. Batasi langkah, waktu, token dan biaya per permintaan. Hentikan loop yang mengulang input tanpa kemajuan.
4. Validasi keluaran dan kutip hasil program untuk angka. Klien hanya menerima [komponen terdaftar](ui/DSD.md). Simpan jejak minimal tanpa kredensial atau isi profil mentah.
5. Ikat konfirmasi manusia ke pemilik, usaha, revisi, ringkasan parameter dan kedaluwarsa. Periksa kembali dalam transaksi. Demo hanya menyimpan rencana. Integrasi eksternal kelak membutuhkan izin terpisah, kunci idempoten dan rekonsiliasi bila status tidak pasti.

Saat provider gagal, pertahankan data dan sediakan simulasi manual. Ulangi hanya operasi aman dengan jeda dan batas percobaan. Untuk efek berstatus tidak pasti, periksa status sebelum mencoba lagi. Batasi permintaan, gunakan TLS, cookie sesi HttpOnly dan Secure, perlindungan CSRF, parameter SQL terikat, serta secret server terpisah per lingkungan. Uji batas antarusaha di API, alat, pencarian dan cache.

Gemini merupakan kandidat adapter. Jangan mengirim data asli UMKM, identitas, kredensial atau dokumen mentah ke model. Untuk demonstrasi gunakan data sintetis. Pertahankan alur manual bila kebijakan data tidak mengizinkan pengiriman. Rekam ID permintaan, versi alat, referensi bukti, hasil validasi, durasi dan alasan penghentian. Tampilkan kepada pemilik langkah yang dilakukan dan asal angka tanpa menyimpan percakapan internal model.

### Antarmuka, respons lambat dan laporan

Kembangkan setiap alur dari [desain layar](ui/DSD.md) dan kontrak di atas. Gunakan adapter uji terpisah sampai UI disetujui. Lalu ganti adapter dengan implementasi nyata dan ulangi skenario yang sama. Jangan menyertakan pemicu tes, endpoint mock, akun contoh atau respons buatan dalam hasil produksi.

Klien memberi nomor urut perubahan per tampilan dan mencocokkan usaha, versi serta nomor urut sebelum menampilkan hasil. Saat menunggu, tandai angka lama dan cegah persetujuan. Jika gagal, pertahankan isian dan arahkan fokus ke kolom bermasalah. Komponen RiskSummary, ScenarioComparison dan PlanReview hanya menerima referensi sesuai registri. Tolak HTML, skrip, URL dan tipe asing. Sediakan teks serta tabel yang dapat dibaca tanpa grafik.

**Usulan Canvas setelah inti disetujui.** Simpan revisi laporan dengan referensi versi simulasi, blok tulisan, sel masukan, sel hasil dan grafik. Perubahan sel masukan membuat percobaan terpisah. Grafik dan tabel membaca hasil yang sama. Tandai paragraf yang memakai hasil lama dan pertahankan catatan pribadi. Jika dua editor menyimpan revisi yang sama, minta peninjauan konflik. Jangan menulis kembali ke profil atau keputusan.

Ekspor PDF untuk cetak, DOCX untuk tulisan dan XLSX untuk lembar kerja harus memakai satu revisi yang ditinjau. Cegah teks tak tepercaya menjadi formula spreadsheet. Periksa izin sebelum membuat dan mengunduh berkas. Batasi masa akses dan bersihkan berkas sementara. Uji tabel panjang, pemisahan halaman, satuan, nilai negatif serta angka grafik setelah dibuka kembali. Impor berkas luar dan tingkat kesetiaan tata letak masih perlu diputuskan.

## Bukti penerimaan yang perlu dikumpulkan

Semua baris berikut adalah rancangan uji. Belum ada hasil pengujian fitur. Pisahkan fixture, adapter dan alat uji per modul dari kode produksi. Gunakan tanggal dan jam tetap untuk bukti kedaluwarsa. Uji penolakan dan kesalahan dengan hasil yang diharapkan secara eksplisit.

| PRD | Skenario | Bukti lulus |
|---|---|---|
| A1 | Simpan resep warung dan buka ulang | Kas Rp1.300.000 dan hubungan pemasok, bahan, produk dapat ditelusuri |
| A2 | Kosongkan berat karung, coba akses versi dari usaha kedua | Draf utuh, konfirmasi tertahan. Akses lintas usaha 404, termasuk melalui alat dan cache |
| B1 | Masukkan kenaikan Rp1.000 dua kali dari sumber sama | Satu paparan −Rp100.000, kekurangan Rp30.000 dan satu bukti aktif |
| B2 | Gunakan bahan asing, penawaran lampau dan dua harga bertentangan | Tidak ada peringatan tanpa paparan. Harga lama ditandai. Konflik meminta pilihan |
| C1 | Hitung enam baris tabel dengan hitungan independen | Semua kas dan jarak aman cocok. Kas Rp1.215.000 hanya berlaku bila pembelian ikut turun pada contoh 90 porsi |
| C2 | Ubah opsi berulang, balik urutan respons, ubah versi profil | Acuan tetap, hanya respons terkini tampil, persetujuan usang ditolak. Uji volume negatif, defisit dan pembulatan dua arah |
| D1 | Matikan provider dan ulangi dengan syarat 100 lalu 90 porsi | Perbandingan manual tersedia. Satu opsi lolos untuk 100 porsi. Tidak ada yang lolos untuk keduanya |
| D2 | Tolak, kedaluwarsakan izin, kirim persetujuan paralel dan putuskan koneksi setelah commit | Masing-masing kasus terpisah. Maksimal satu keputusan per revisi dan nol efek eksternal |
| E1 | Konfirmasi Rp1.220.000 terhadap Rp1.250.000 | Selisih −Rp30.000 dari perkiraan dan −Rp10.000 dari cadangan |
| E2 | Kirim draf, minggu lain, duplikat, koreksi Rp1.240.000 lalu cabut izin | Satu hasil efektif dengan selisih −Rp10.000 dari perkiraan. Setelah pencabutan tidak ada kontribusi ke saran |

Bedakan bukti UI dengan fixture, sistem dengan data uji, integrasi dengan implementasi nyata dan perjalanan lengkap dari masuk sampai membaca ulang hasil. Cantumkan versi yang diuji, skenario, hasil aktual dan keterbatasan. Lampirkan tangkapan layar untuk perubahan UI. Kelulusan fixture hanya menutup pengujian UI terkait.

## Rilis dan pemulihan

Untuk demo lokal gunakan SQLite pada disk persisten. Untuk banyak pengguna di hosting sementara, pilih PostgreSQL terkelola dan batasi koneksi. Terapkan kebijakan per baris sebagai lapisan tambahan dengan peran aplikasi tanpa hak bypass. Uji migrasi, backup dan restore pada data sintetis.

Sebelum memilih hosting gratis, ukur waktu mulai dingin, batas eksekusi, memori, koneksi, kuota AI, biaya keluar data dan masa simpan cadangan. Ketersediaan kuota perlu diverifikasi pada paket terpilih. Jangan menjanjikan layanan terus aktif.

Setelah target disetujui, uji build pada SHA yang ditinjau, terapkan migrasi kompatibel, rilis artefak yang sama ke staging, lalu periksa akses, simulasi contoh dan isolasi. Promosikan setelah persetujuan manusia. Jika verifikasi gagal, hentikan promosi, pulihkan artefak sebelumnya dan jalankan prosedur pemulihan data yang telah diuji. [Gate fondasi](testing/README.md) belum melakukan deployment.

Pantau kegagalan menurut operasi, waktu respons, penolakan versi lama, kuota model dan permintaan ganda dengan ID korelasi. Pisahkan kegagalan layanan dari penolakan masukan yang benar. Jangan catat isi nota, nominal pribadi atau token. Bila muncul indikasi kebocoran lintas usaha, hentikan jalur terdampak, cabut sesi terkait dan verifikasi isolasi sebelum dibuka kembali.

Uji pemulihan cadangan di lingkungan terisolasi. Periksa jumlah versi profil, keterkaitan keputusan dan hasil, izin yang dicabut serta hitung ulang kasus warung. Jangan memulihkan seluruh basis data untuk kegagalan tampilan. Jika migrasi tidak kompatibel, hentikan penulisan dan rekonsiliasi perubahan sejak cadangan sebelum membuka akses.

### Keputusan sebelum penggunaan nyata

- Tim produk memeriksa [panduan kompetisi](competition/README.md), batas demo, peran tambahan dan kebutuhan Canvas bersama pemilik usaha.
- Tim teknis menguji hosting frontend ke server pemilik, metode masuk, kapasitas penyimpanan, durasi sesi dan batas permintaan. Catat pilihan berdasarkan hasil pengukuran.
- Penanggung jawab data menyepakati masa simpan per jenis data, penghapusan dari cadangan, batas kehilangan data yang dapat diterima dan waktu pemulihan. Uji pemulihan sebelum menggunakan data nyata.
- Tim penguji memverifikasi perhitungan, hak akses, pemulihan manual serta perjalanan lengkap. Tunda rilis bila ada selisih yang belum dijelaskan, data lintas usaha atau persetujuan ganda.
