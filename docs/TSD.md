# Spesifikasi teknis ARSA

Status usulan · Versi 0.1 · Penanggung jawab Tim ARSA · Diperbarui 17 Desember 2026

Tim pengembang menggunakan rancangan ini untuk membangun satu alur [A–D](PRD.md) setelah persetujuan. Belum ada aplikasi, layanan produksi atau dependensi runtime yang dipasang. [Evaluasi kandidat](references/stack.md) memuat alasan dan syarat adopsi.

## Batas modul dan proses

Usulan awal berupa monolit modular. Satu repositori dan satu backend Python memiliki aturan domain. Modul profil memasok versi data ke risiko dan simulasi. Modul rencana mengonsumsi hasil simulasi. Orkestrator agen hanya memakai operasi publik modul. Modul domain tidak mengimpor SDK model, HTTP atau komponen UI.

| Lokasi | Tanggung jawab | Batas |
|---|---|---|
| Klien SvelteKit | Formulir, navigasi, perbandingan dan persetujuan | Tidak menyimpan kunci provider atau menetapkan identitas usaha secara otoritatif |
| Serverless opsional | Menyajikan aset atau meneruskan permintaan singkat ke API | Anggap disk sementara. Tanpa sesi persisten di memori, kalkulasi ganda atau pekerjaan panjang |
| Backend FastAPI | Autentikasi, transaksi, kalkulasi, kebijakan alat, model dan audit tindakan | Satu proses layanan untuk demo. Validasi ulang semua masukan |
| Worker opsional | Analisis panjang yang melebihi durasi permintaan | Pakai kode domain sama. Klaim pekerjaan dengan batas waktu, deduplikasi dan jumlah percobaan terbatas |

Mulai dengan build statis untuk rute yang dapat diprarender dan API pada origin yang sama. Ambil data privat sesudah autentikasi. Jika rute perlu server saat permintaan, evaluasi adapter server. Jangan memasukkan profil usaha ke hasil build.

## Kontrak HTTP yang diusulkan

Gunakan JSON di bawah `/v1/businesses/{business_id}`. Server mencocokkan sesi dengan keanggotaan dan peran pada setiap operasi. ID berupa UUID, waktu UTC ISO 8601, tanggal bisnis mengikuti zona usaha dan jumlah uang berupa bilangan bulat IDR. Tolak properti asing. Gunakan `Idempotency-Key` per usaha, aktor dan operasi untuk semua POST. Kunci sama dengan isi berbeda menghasilkan 409.

| Operasi | Masukan minimum | Hasil |
|---|---|---|
| POST /profiles | periode, saldo, cadangan, produk, volume, resep, biaya | 201 dengan profile_id, version dan kondisi awal |
| GET /profiles/{profile_id} | versi yang diminta | 200 dengan profil yang diizinkan |
| POST /risks | profile_id, version, observasi, asal, tanggal dan satuan | 201 dengan risk_id, paparan, keyakinan dan bukti |
| POST /simulations | risk_id, version, daftar alternatif dan asumsi | 201 dengan simulation_id, acuan, kas tiap opsi dan selisih |
| POST /plans | simulation_id, kendala dan tujuan | 201 dengan plan_id, revision, tindakan dan status menunggu |
| POST /plans/{plan_id}/decisions | revision, pilihan setuju atau tolak, hash parameter | 201 dengan decision_id dan status tersimpan |
| POST /outcomes | decision_id, periode, realisasi dan konfirmasi | 201 dengan selisih dan status observasi |

Kesalahan mengembalikan `code`, `message`, `request_id` dan kolom bermasalah bila aman. Gunakan 401 untuk sesi tidak valid, 403 untuk peran kurang, 404 untuk objek di luar usaha, 409 untuk versi usang, 422 untuk input salah, 429 untuk kuota dan 503 untuk layanan gagal. Tampilkan langkah pemulihan tanpa membocorkan data internal. Untuk proses asinkron kelak, kembalikan 202 dan ID pekerjaan terotorisasi.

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

## Jalankan agen dengan izin terbatas

1. Muat konteks minimum. Perlakukan dokumen luar dan keluaran model sebagai data tak tepercaya. Adapter provider menerima konteks serta skema alat dan menghasilkan usulan panggilan atau jawaban. SDK vendor tetap di adapter.
2. Registri mendefinisikan nama, versi skema, peran, efek, batas waktu dan anggaran. Mulai dengan `read_profile`, `assess_risk`, `simulate` dan `draft_plan`. Fungsi persetujuan hanya tersedia bagi manusia.
3. Tolak alat asing, atribut tambahan, tipe salah, akses lintas usaha dan nilai di luar domain sebelum memanggil fungsi. Ambil identitas dari sesi. Batasi langkah, waktu, token dan biaya per permintaan. Hentikan loop yang mengulang input tanpa kemajuan.
4. Validasi keluaran dan kutip hasil program untuk angka. Klien hanya menerima [komponen terdaftar](ui/DSD.md). Simpan jejak minimal tanpa kredensial atau isi profil mentah.
5. Ikat konfirmasi manusia ke pemilik, usaha, revisi, ringkasan parameter dan kedaluwarsa. Periksa kembali dalam transaksi. Demo hanya menyimpan rencana. Integrasi eksternal kelak membutuhkan izin terpisah, kunci idempoten dan rekonsiliasi bila status tidak pasti.

Saat provider gagal, pertahankan data dan sediakan simulasi manual. Ulangi hanya operasi aman dengan jeda dan batas percobaan. Untuk efek berstatus tidak pasti, periksa status sebelum mencoba lagi. Batasi permintaan, gunakan TLS, cookie sesi HttpOnly dan Secure, perlindungan CSRF, parameter SQL terikat, serta secret server terpisah per lingkungan. Uji batas antarusaha di API, alat, pencarian dan cache.

## Rilis dan pemulihan

Untuk demo lokal gunakan SQLite pada disk persisten. Untuk banyak pengguna di hosting sementara, pilih PostgreSQL terkelola dan batasi koneksi. Terapkan kebijakan per baris sebagai lapisan tambahan dengan peran aplikasi tanpa hak bypass. Uji migrasi, backup dan restore pada data sintetis.

Sebelum memilih hosting gratis, ukur waktu mulai dingin, batas eksekusi, memori, koneksi, kuota AI, biaya keluar data dan masa simpan cadangan. Ketersediaan kuota perlu diverifikasi pada paket terpilih. Jangan menjanjikan layanan terus aktif.

Setelah target disetujui, uji build pada SHA yang ditinjau, terapkan migrasi kompatibel, rilis artefak yang sama ke staging, lalu periksa akses, simulasi contoh dan isolasi. Promosikan setelah persetujuan manusia. Jika verifikasi gagal, hentikan promosi, pulihkan artefak sebelumnya dan jalankan prosedur pemulihan data yang telah diuji. [Gate fondasi](testing/README.md) belum melakukan deployment.
