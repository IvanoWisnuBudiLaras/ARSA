# Alur empat anggota

Gunakan [panduan agen](../../AGENTS.md) saat mengambil tugas. Anggota yang tersedia dapat menangani bagian mana pun. Satu orang memegang hasil tugas, orang lain meninjau. Dua lainnya dapat mengambil tugas independen atau membantu validasi. Usulan minimum satu persetujuan manusia per PR menunggu keputusan tim.

## Dari issue sampai bukti

1. Tulis ID, masalah pengguna, contoh input dan hasil yang diharapkan, batas lingkup, dependensi, pemilik dan area perubahan. Tandai **perlu klarifikasi** jika bukti atau izin kurang.
2. Pindahkan ke **siap** setelah kriteria dapat diuji dan [fixture atau skenario](../testing/README.md) tersedia. Saat mulai, tandai **dikerjakan** dan umumkan perubahan pada kontrak bersama. Jika terblokir, catat penyebab dan siapa yang bisa menyelesaikannya.
3. Ajukan **review** dengan satu baris untuk setiap kriteria. Cantumkan ID kriteria, file atau modul, perintah atau langkah uji, hasil, revisi yang diuji, dan risiko tersisa. Jangan salin isi jurnal. Jika SHA berubah, perbarui bukti yang terdampak.
4. Peninjau memeriksa kasus gagal, dampak lintas modul, tes yang dihapus atau dilemahkan, dan regresi. Kembalikan ke pemilik jika ada celah. Tandai **selesai** sesudah review dan semua bukti wajib tersedia.

## Keputusan terbuka

| Keputusan | Pihak yang perlu menyetujui | Bukti yang dibutuhkan |
|---|---|---|
| Syarat wajib dan ruang demo | Ketua dan tim produk | [Guidebook resmi](../competition/README.md) serta pemetaan fitur |
| Pilihan stack, provider, hosting dan anggaran | Tim dan pemilik anggaran | [Evaluasi kandidat](../references/stack.md), biaya, lokasi data dan batas kuota |
| Aturan merge dan jumlah reviewer | Empat anggota | Perlindungan main dan persetujuan review |
| Data nyata, batas risiko dan tolok ukur manfaat | Pemilik produk bersama pengguna | Izin, contoh transaksi terverifikasi dan uji pemahaman |

## Usulan urutan issue

- **ARSA-01** — Validasi guidebook, setujui ruang demo, kontrak data sintetis, dan aturan review.
- **ARSA-02** — Susun kontrak dan fixture [contoh warung](../PLD.md). Uji alur profil, risiko dan simulasi di UI ponsel, lalu minta persetujuan.
- **ARSA-03** — Setelah UI disetujui, uji kalkulasi tanpa model, termasuk nol, pembulatan dan satuan. Hubungkan profil terisolasi, risiko dan simulasi ke UI. Buktikan A1–C2.
- **ARSA-04** — Uji UI rencana dengan fixture dan minta persetujuan. Setelah itu integrasikan agen dan uji batas alat, penolakan dan persetujuan pemilik. Buktikan D1–D2 sebelum menambah personalisasi.
