# ARSA E-03 UI · Codex · sesi 7c9a

Tugas: issue #54, Implementasi UI Evaluasi Rekomendasi.

## 2026-12-26 · Asia/Jakarta

- Instruksi manusia: selesaikan issue #54 dan buat PR dengan komentar detail pekerjaan.
- Konteks terverifikasi: issue menyediakan skenario warung dengan perkiraan kas akhir Rp1.250.000, hasil Rp1.220.000, periode rekomendasi satu minggu, periode berbeda dan nilai hasil kosong. Acceptance criteria meminta pratinjau selisih −Rp30.000, konfirmasi sebelum hasil dipakai, serta penahanan penyimpanan ketika periode atau angka tidak valid.
- Usulan: buat layar evaluasi yang dapat memakai konteks rekomendasi melalui kontrak adapter, mempertahankan input saat validasi atau simpan gagal, dan meminta konfirmasi sebelum adapter dipanggil. Fixture berada di luar bundle aplikasi. Adapter runtime tetap menyatakan konteks belum tersedia sampai integrasi layanan ada.
- Status: usulan implementasi untuk PR #54; belum direview atau diterima.
