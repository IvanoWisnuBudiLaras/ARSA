# Ivano · Codex · YBi7Ft · CORE-06 #8

25 Desember 2026 WIB, 14.31 — Ketua meminta percepatan. Filter kosong pada valid_until harus mempertahankan null agar data dapat dibaca ulang. Tiga kasus gagal sebelum perbaikan.

2026-12-25T14:31:55+07:00 — Revisi langsung pada PR #84. Perlakukan filter anak kosong dan False sebagai bukan pengecualian penuh. 137 tes backend dengan uv.lock, quick dan git diff --check lulus. Menunggu peninjau, tanpa merge.
