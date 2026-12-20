# ADR 0001 — Batas tanggung jawab agen dan program

Status diterima · 17 Desember 2026 · Tim ARSA

## Konteks

Pemilik UMKM perlu menelusuri angka ke data usaha dan memahami akibat suatu tindakan. Keluaran model dapat berubah untuk masukan yang sama. Tim juga perlu dapat mengganti penyedia model.

## Keputusan

Program memvalidasi identitas, izin, satuan dan argumen alat serta menghitung hasil finansial. Agen menafsirkan kebutuhan, memilih alat terdaftar dan menjelaskan hasilnya. Pemilik menyetujui tindakan yang berdampak eksternal. Kode domain berdiri terpisah dari SDK penyedia. Aturan ini berlaku di satu repositori ARSA.

## Alternatif

Menyerahkan kalkulasi dan eksekusi langsung kepada model mengurangi kode awal, tetapi mempersulit reproduksi dan pengendalian izin. Alur formulir tetap tanpa agen memudahkan pengujian, tetapi membatasi bantuan ketika data pengguna belum lengkap.

## Alasan

Pemisahan ini membuat simulasi dapat diuji tanpa akses model. Pengguna dapat memeriksa asumsi dan menolak tindakan sebelum ada dampak nyata.

## Konsekuensi

Tim memelihara skema alat, uji perhitungan dan skenario penolakan. Perubahan penyedia harus lulus kontrak yang sama. Pilihan framework, basis data dan hosting masih berupa [usulan teknis](../../TSD.md).
