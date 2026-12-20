# Arsitektur dan pembagian tanggung jawab

Rancangan implementasi. Pilih jalur paling pendek yang tetap menguji satu keputusan pemilik dari awal sampai selesai. Target awal satu proses FastAPI dan PostgreSQL. Tambahkan worker terpisah bila durasi atau keandalan pekerjaan memang membutuhkannya. [Kontrak](../api/README.md) dan [kamus data](data.md) menentukan batas antarbagian.

```mermaid
flowchart LR
    P[Peramban pemilik] -->|HTML CSS JS publik| W[Ekspor Next.js]
    P -->|HTTPS dan sesi| G[Gerbang API]
    G --> A[FastAPI]
    A --> I[Sesi dan hak cabang]
    A --> D[Profil risiko simulasi rencana hasil]
    A --> O[Orkestrator agen]
    O --> V[Validasi konteks dan izin alat]
    V --> D
    O --> M[Adapter model]
    M -->|Konteks sintetis tersaring| L[Penyedia AI]
    A --> J[Antrean pekerjaan]
    J --> O
    I --> DB[(PostgreSQL)]
    D --> DB
    J --> DB
    D --> R[Adapter sumber resmi]
    A --> X[Ukuran layanan tersanitasi]
```

Model tidak memiliki koneksi ke PostgreSQL atau sesi pengguna. Gerbang memeriksa ukuran, asal dan laju permintaan. API memutuskan izin per operasi. Database membatasi baris sebagai perlindungan tambahan. Alat model melewati pemeriksaan yang sama dengan permintaan manual. Pemilik melihat hasil dan sumber tanpa melihat rahasia sistem.

## Peta implementasi

| Lokasi | Tanggung jawab | Batas yang diuji |
|---|---|---|
| web/src/app pada PR frontend | Rute Usaha, Risiko dan Rencana, interaksi dan keadaan layar | Ekspor statis dengan halaman kosong yang jujur. Tidak ada data usaha di HTML hasil build |
| web/src/lib pada PR frontend | Komponen, token, kontrak tampilan, pemformatan dan adapter | Adapter memetakan data API. Perubahan tampilan tidak mengubah rumus atau izin |
| api/app/http dan api/app/auth, usulan | Rute, verifikasi sesi, token, serialisasi aman dan ID permintaan | Hanya layanan aplikasi menerima konteks yang sudah diperiksa. Jangan percaya ID dari badan permintaan |
| api/app/domain, usulan | Profil, bukti, fungsi hitung, kelayakan, keputusan dan evaluasi | Dapat diuji tanpa jaringan, ORM atau SDK model. Risiko dan simulasi memakai hitungan murni yang sama |
| api/app/services dan api/app/agents, usulan | Orkestrasi kasus penggunaan, anggaran, pendaftaran alat dan penyusunan usulan | Panggilan alat tidak bisa mengesahkan tindakan untuk pemilik |
| api/app/adapters dan api/migrations, usulan | Persistensi, penyedia model, sumber harga dan migrasi | Uji kegagalan, pemakaian ulang koneksi, izin data, batas waktu dan pergantian penyedia |
| tests/fixtures dan tests/quality | Contoh terpisah dan pengujian alat | Dilarang memuat bahan uji sebagai data baru di produksi |

## Batas sinkron dan asinkron

**Interaksi langsung.** Buka sesi, periksa konteks, validasi kontrak, baca versi, hitung, simpan, kembalikan ID dan versi. Respons yang terlambat tidak boleh mengganti opsi baru pada layar. Jika referensi usang, kembalikan konflik dan daftar yang perlu ditinjau.

**Pekerjaan panjang.** Buat pekerjaan dan rekam identitas aktor, konteks cabang, jenis, versi dan waktu kedaluwarsa dalam transaksi singkat. Worker mengklaim dengan batas waktu. Periksa izin sebelum membaca dan sebelum menulis. Jangan menahan koneksi selama menunggu model. Saat klaim habis, ambil ulang hanya pekerjaan yang aman dan cocokkan hasil lama. Perlakukan status penyedia yang tidak diketahui sebagai perlu rekonsiliasi. Pembatalan menang bila tersimpan lebih dulu.

**Kegagalan sebagian.** Jika model tidak tersedia, perhitungan berjalan dan saran manual tetap bisa ditinjau. Jika sumber tidak tersedia, minta tanggal atau harga pemasok. Jika PostgreSQL gagal, jangan mengklaim keputusan tersimpan. Jika sesi berakhir, bersihkan tampilan lalu pulihkan hanya setelah pengguna terverifikasi. Jika akses lintas usaha terdeteksi, tutup jalur terdampak dan ikuti [penanganan insiden](../operations/runbook.md).

## Kontrak tampilan untuk CORE-02

Petakan state menjadi loading, empty, ready atau error. Ambil projectedCash dari closing_cash opsi aktif, reserveLimit dari versi profil terkait dan baselineCash dari baseline_cash. Jelaskan pembanding benefit terpisah. Status belum lengkap muncul bila data hitung tidak mencukupi. Jangan mengambil baseline dari uang awal bila label menyatakan acuan usaha.

Dalam rancangan awal PR frontend, formulir cepat menghitung saldo awal dikurangi biaya tetap saja. Angka itu berguna untuk menjawab berapa uang tersisa sebelum penjualan dan pembelian. Jangan menandainya sebagai proyeksi lengkap A1 atau memakainya untuk keputusan D1. Uji terpisah saldo negatif dari catatan lama, angka pecahan rupiah, porsi pecahan, nilai kosong dan bilangan besar sebelum mengganti adapter awal.
