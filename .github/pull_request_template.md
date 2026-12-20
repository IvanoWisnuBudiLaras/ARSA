## Issue dan ringkasan

Closes #<!-- Isi satu nomor issue. Perbarui PR ini untuk revisi. -->

<!-- Jelaskan perubahan, manfaat bagi pengguna, batas lingkup, modul dan acuan BRD, PRD atau ADR. -->

## Fixture, kriteria penerimaan dan bukti

<!-- Tautkan fixture atau tulis kondisi awal, input dan langkah uji. Tambahkan satu baris per kriteria. -->

| Kriteria | Skenario dan ekspektasi | Hasil aktual | Gate, perintah, bukti, lingkungan dan SHA |
|---|---|---|---|
| | | NOT TESTED | |

## Status integrasi

<!-- Gunakan PASS atau FAIL untuk tes yang dijalankan, BLOCKED bila terhalang dan NOT APPLICABLE bila di luar lingkup. Tautkan bukti dan sebutkan bagian yang masih memakai mock. -->

- UI verified with fixture — NOT TESTED
- System verified with test data — NOT TESTED
- Integration verified with real implementation — NOT TESTED
- End-to-end verified — NOT TESTED

<!-- Issue UI dapat selesai dengan fixture. Fitur lengkap memerlukan integrasi nyata yang berhasil. -->

## Tangkapan layar dan persetujuan UI

<!-- Wajib untuk perubahan UI. Lampirkan tampilan hasil dan kondisi gagal yang relevan. Untuk integrasi, tautkan persetujuan UI dan jelaskan perubahan alur. -->

## Build produksi dan keterbatasan

- Pemeriksaan artefak produksi — NOT TESTED
<!-- Cantumkan bukti isolasi fixture, provider dan endpoint mock, serta ketiadaan kontrol debug, data awal sintetis dan jawaban AI palsu. Jelaskan jika tidak relevan. -->
- Risiko regresi, perubahan kontrak dan persetujuan pengecualian gate —
- Keterbatasan dan pekerjaan tersisa —

- [ ] Untuk perubahan aplikasi, bukti build menunjukkan tidak ada endpoint, kontrol atau data uji, fallback mock otomatis maupun keluaran AI palsu. Jika tidak relevan, jelaskan alasannya.
- [ ] Keputusan penting sudah ditambahkan ke jurnal tanpa menyalin isinya ke PR.
- [ ] Bukti sesuai revisi terakhir dan siap ditinjau.

Minta persetujuan reviewer sebelum merge. Gunakan satu branch dan satu PR untuk issue ini.
