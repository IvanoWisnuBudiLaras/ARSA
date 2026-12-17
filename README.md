# ARSA — Asisten Resiliensi dan Strategi Adaptif

ARSA dirancang untuk membantu pemilik UMKM memahami ancaman usaha, membandingkan dampak finansial, dan memilih langkah pemulihan. Repositori ini berisi fondasi pengembangan dan spesifikasi produk. Aplikasi belum tersedia.

## Contoh keputusan

Sebuah warung menjual 100 porsi per minggu. Saat biaya bahan naik Rp1.000 per porsi, kas akhir berkurang Rp100.000 jika volume tetap. Bagaimana jika harga jual naik Rp500, tetapi penjualan turun menjadi 90 porsi? Ikuti [perhitungan dan uji sensitivitas](docs/PLD.md) untuk memeriksa pilihan itu.

## Mulai dari kebutuhan pengguna

- [Kebutuhan bisnis](docs/BRD.md) dan [alur produk](docs/PRD.md) menjelaskan pengguna, lingkup dan kriteria penerimaan.
- [Sistem desain](docs/ui/DSD.md) menjelaskan cara menampilkan risiko dan meminta persetujuan pemilik.
- [Spesifikasi teknis](docs/TSD.md), [evaluasi teknologi](docs/references/stack.md) dan [keputusan arsitektur](docs/architecture/adr/0001-batas-agen.md) membedakan rancangan dari keputusan yang diterima.
- [Peta kompetisi](docs/competition/README.md) mencatat persyaratan yang masih perlu dikonfirmasi.

## Berkontribusi

Baca [panduan agen dan anggota](AGENTS.md) serta [alur kerja tim](docs/development/README.md). Gunakan data sintetis. Semua catatan di repositori ini bersifat publik. Ikuti [prosedur jurnal](docs/decisions/README.md) sebelum mencatat keputusan.

Untuk memeriksa fondasi, gunakan checkout Git lengkap dengan Bash, Git dan Go. Jalankan perintah berikut dari akar repositori. Penggunaan pertama memerlukan jaringan untuk mengunduh alat pemeriksaan.

```bash
bash scripts/check-foundation.sh
```

Periksa SHA yang dicetak dan pastikan perintah selesai dengan kode 0. Lihat [cakupan pemeriksaan](docs/testing/README.md) untuk menafsirkan hasil.

## Lisensi

Materi proyek menggunakan [lisensi MIT](LICENSE). Referensi eksternal mengikuti lisensi masing-masing.
