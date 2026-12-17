# Kebijakan produksi · 17 Desember 2026

Anggota pemilik repositori · Agen OpenAI Codex · Sesi produksi-01 · Tugas ARSA-POL-01

## 05.56.23 UTC

Pemilik repositori meminta kebijakan Production-First untuk setiap issue, dengan fixture sebelum implementasi, UI disetujui lebih dulu, isolasi mock dan satu PR per issue. GitHub belum berisi issue atau PR. Keputusan awal tim memakai panduan dan template GitHub agar bukti mudah ditinjau tanpa menambah layanan.

Skenario sebelum perubahan. Penulis issue simulasi warung harus bisa menentukan input, kondisi gagal dan kas akhir yang diharapkan. Peninjau PR UI harus bisa membedakan hasil fixture dari integrasi nyata, meminta tangkapan layar, dan menahan penyelesaian fitur jika integrasi belum teruji. Untuk tugas dokumentasi, verifikasi struktur template, tautan dan gate fondasi. Status direncanakan.

## 05.58.39 UTC

Konteks sebelum commit untuk issue #1. Sesuai permintaan pemilik repositori, Codex memisahkan empat tingkat bukti, menyelaraskan urutan kerja UI dan integrasi, serta menambahkan formulir wajib dan template satu PR per issue. Pilihan issue kosong dinonaktifkan di antarmuka GitHub untuk mengurangi pekerjaan tanpa skenario. Penggunaan CLI tetap mengikuti panduan tim. Tidak ada layanan tambahan.

Validasi lokal berhasil untuk empat kolom wajib, konfigurasi formulir, empat status awal, tautan, tiga perhitungan dan pemeriksaan diff. Status verifikasi aplikasi dan build produksi NOT TESTED karena perubahan hanya menyentuh panduan dan template. Keputusan diajukan untuk review melalui PR.
