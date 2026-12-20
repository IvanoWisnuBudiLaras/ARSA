# Kontrak HTTP dan perjalanan contoh

[OpenAPI 3.1](openapi.yaml) adalah rancangan untuk Next.js dan FastAPI. Contoh bersifat sintetis, server relatif `/v1` belum menjamin endpoint tersedia. [TSD](../TSD.md) mengatur aturan usaha, izin dan kondisi balapan. Bila skema dan kode berbeda, hentikan integrasi bagian itu, tetapkan perubahan yang disepakati, lalu perbarui keduanya beserta uji regresi.

## Cara membaca satu permintaan

Semua data privat membutuhkan cookie sesi. Untuk mutasi terautentikasi, periksa Origin dan token CSRF. Semua POST membawa Idempotency-Key berupa UUID. Untuk langkah masuk sebelum ada sesi, batasi kunci dengan tujuan, tantangan dan identitas kontak yang dilindungi. Jangan menyimpan kode masuk mentah sebagai hasil yang dapat diputar ulang. Beri respons netral saat kontak belum terdaftar. Pembuatan usaha memerlukan pengguna terverifikasi. API menentukan hak dari sesi, bukan dari peran yang dikirim klien.

Identitas contoh berakhiran 02 untuk cabang, 03 untuk produk, 04 untuk bahan, 05 untuk pemasok. Anggap usaha dan hak pemilik sudah tersedia. Pakai jam sintetis 7 Desember 2026 pukul 08.15 WIB sampai persetujuan, lalu pindah ke 14 Desember untuk realisasi. Tanggal awal periode realisasi tetap 7 Desember. Jangan mengirim contoh ke produksi.

| Operasi dalam berkas | Apa yang diuji | Acuan untuk langkah berikutnya |
|---|---|---|
| createProfile | Saldo Rp1 juta, cadangan Rp1,23 juta, biaya tetap Rp100 ribu, 100 porsi | profile_id, versi 1 dan kas Rp1,3 juta. Draf boleh kosong sebagian. Konfirmasi memerlukan data lengkap |
| assessRisk | Bukti biaya baru Rp7.000 per porsi untuk bahan pada versi itu | risk_id dan dampak −Rp100.000. Jika masa berlaku lewat, jangan klaim harga terkini |
| simulate | Harga baru Rp10.500. Pembelian mengikuti penjualan atau dibayar untuk 100 porsi | simulation_id dan tiga option_id. Uang akhir Rp1.250.000, Rp1.215.000 dan Rp1.145.000 |
| createPlan | Pemilik memilih hanya syarat 100 porsi. Anggaran tindakan nol | plan_id, revisi, sidik parameter dan tenggat. Jika 90 porsi juga wajib aman, hentikan sebelum persetujuan |
| decide | Pemilik meninjau dan menyetujui revisi 1 sebelum kedaluwarsa | decision_id dan pelaksanaan masih belum diketahui. Tidak ada pembelian atau perubahan harga otomatis |
| recordOutcome | Pelaksanaan dan hasil Rp1.220.000 dikonfirmasi. Izin mengingat dimatikan | outcome_id, revisi 1 dan selisih −Rp30.000. Jangan menambah memori |
| correctOutcome | Koreksi berdasarkan revisi 1 menjadi Rp1.240.000 | ID hasil sama, revisi 2, selisih −Rp10.000 terhadap prediksi dan +Rp10.000 terhadap cadangan |

**Pembanding.** Dalam contoh, shock_cash selalu Rp1.200.000 pada 100 porsi. Benefit mengukur perubahan total terhadap acuan tersebut. Pada 90 porsi dan pembelian ikut turun, benefit Rp15.000 mencakup efek volume. Untuk mengisolasi perubahan harga saja, buat pembanding lain dengan volume dan pembelian sama. Pada 90 porsi dan harga Rp10.000, kas Rp1.170.000. Efek harga murni Rp45.000. Jangan menukar kedua angka pada grafik.

## Operasi di luar tujuh langkah

| Kelompok | Urutan dan syarat |
|---|---|
| Akses | requestCode, verifyContact, getSession, listBusinesses, createBusiness, signOut, requestDeletion. Verifikasi ulang sebelum penghapusan. Tahan penghapusan pemilik tunggal sampai ada pemindahan atau penutupan usaha yang disahkan |
| Profil | listProfiles, getProfile, reviseProfile, deleteDraft. Periksa periode dan cabang. Versi aktif harus cocok sebelum penulisan |
| Riwayat | getRisk, getSimulation, listPlans, getPlan, revisePlan, findDecision, getOutcome. Jangan menghitung ulang versi historis dengan rumus terbaru |
| Percakapan | startConversation, sendMessage, listMessages. Kirim pesan menghasilkan pekerjaan. Setelah selesai ambil pesan menurut ID dan kursor. Urutan stabil pada waktu identik |
| Pekerjaan | startJob, readJob, cancelJob. Integrasi impor dan ekspor berkas masih memerlukan spesifikasi unggahan, penyimpanan, validasi dan unduhan terpisah |
| Ingatan | listMemories, forget, setPreferences. Pencabutan harus langsung mencegah pengambilan hasil lama dan pembentukan ringkasan baru |
| Operasi | readiness hanya mengungkap kesiapan umum. adminHealth membutuhkan sesi admin dan mengembalikan ukuran agregat tanpa isi usaha |

## Yang harus diperiksa di server

- Tolak 401 untuk sesi kedaluwarsa. Setelah masuk ulang, jangan otomatis menyetujui keputusan sebelumnya. Gunakan 403 saat cakupan dikenal tetapi tindakan dilarang dan 404 untuk objek di luar usaha agar keberadaannya tidak bocor.
- Tolak 409 untuk versi usang, sidik berbeda atau kunci sedang diproses. Jika koneksi putus setelah keputusan, cari keputusan untuk revisi yang sama sebelum mencoba ulang. Jika belum tersimpan, pakai kunci asli. Tolak duplikasi bersamaan meski kunci berbeda.
- Tolak 422 untuk satuan yang tidak bisa dikonversi, opsi dari simulasi lain, daftar referensi ganda, biaya yang terhitung dua kali atau periode hasil yang salah. Satu hasil efektif per keputusan dan periode. Periksa juga syarat antarbidang yang tidak diekspresikan skema.
- Pada 429 patuhi Retry-After. Pada 503 pertahankan draf. Batasi percobaan ulang pada operasi aman. Jangan mengulang tindakan dengan hasil belum pasti.
- Jangan simpan respons privat pada cache publik. Periksa akses saat mengambil hasil dari cache, pekerjaan, pencarian, ekspor dan daftar halaman berikutnya. Tampilkan pesan aman serta ID permintaan ke kanal bantuan, tanpa detail penyedia.

## Menguji rancangan

Jalankan dari akar repo pada lingkungan alat terpisah. Tidak ada kredensial atau API berbayar yang dibutuhkan. Jangan gunakan Python dengan optimasi yang mematikan assertion.

```bash
python3 -m venv /tmp/arsa-contract
/tmp/arsa-contract/bin/python -m pip install openapi-spec-validator==0.9.0 jsonschema==4.26.0 PyYAML==6.0.5
/tmp/arsa-contract/bin/python scripts/check_api_examples.py
```

Pemeriksa membaca contoh, memvalidasi struktur, menguji variasi negatif dan menghitung selisih acuan. Belum ada bukti API nyata. Ketika FastAPI tersedia, periksa skema yang dihasilkan, jalankan ulang seluruh rantai terhadap PostgreSQL uji dengan ID respons aktual dan buktikan perubahan sesudah muat ulang. Skema saja tidak memverifikasi otorisasi, kebenaran kode, urutan waktu atau transaksi.
