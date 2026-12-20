# Matriks kebutuhan, pekerjaan dan bukti

Gunakan tabel ini dari kiri ke kanan untuk merencanakan pekerjaan dan dari kanan ke kiri untuk menelusuri kegagalan. Angka pada kolom issue mengikuti [peta 67 issue dan prasyarat](../development/urutan-issue.md). Nomor T merujuk [kasus penerimaan](penerimaan.md), P dan K ke [evaluasi agen](AGENT-EVALUATION.md). Status di sini menunjukkan bukti minimum yang diperlukan. Hasil runtime tetap NOT TESTED sampai ada laporan dengan SHA terkait.

| Kebutuhan dan kriteria | Issue | Kontrak atau batas yang dinilai | Bukti yang harus tersedia |
|---|---|---|---|
| Fondasi web dan navigasi | 3, 4, 5 | Ekspor Next.js, tiga rute dan kondisi empty/loading/error/ready | T11, uji keyboard dan tangkapan layar 320–1440 px. HTML saja tidak cukup |
| Identitas, kontrak dan isolasi | 6, 7, 8, 9 | requestCode, verifyContact, getSession, listBusinesses, createBusiness, signOut. API dan antrean membaca hak sesi | T02, T05, T06. Uji keanggotaan dua usaha, rollback dan koneksi bekas |
| A1 · Usaha dan profil | 10, 11, 13, 14, 17, 18, 19 | createProfile, getProfile, listProfiles, reviseProfile, deleteDraft | Langkah 1–3 dan T09. Rp1.300.000, asal bahan dan batas produk |
| A2 · Impor dan satuan | 12, 15, 16 | Pemetaan hasil ekstraksi, pemeriksaan tipe berkas dan konversi | T01, T02, K7, K10. Tidak ada konfirmasi otomatis |
| B1 · Risiko yang relevan | 20, 21, 23, 24, 26, 27, 29 | assessRisk, getRisk. Rujuk versi dan bahan yang digunakan | Langkah 4, H1 dan H6. Dampak −Rp100.000 tetap berbeda dari kekurangan Rp30.000 |
| B2 · Bukti, notifikasi dan masa berlaku | 22, 25, 28 | Filter wilayah, mutu, duplikasi dan tanggal sebelum memberi peringatan | T03. Jangan menganggap tidak ada kabar berarti aman |
| C1 · Simulasi dasar dan perubahan | 30, 31, 32, 33, 34, 35, 39 | simulate dan getSimulation. Bandingkan versi sama dan tunjukkan pembanding | Langkah 5, P04–P08. Pembelian tetap dibedakan dari pembelian mengikuti penjualan |
| C2 · Kendala dan stabilitas | 36, 37, 38 | Alokasi stok, utang bertanggal dan batas wajib | T04, T09, P09–P12. Tolak versi lama dan jelaskan pilihan tak layak |
| D1 · Tujuan, alat, strategi | 40, 41, 44, 45, 46, 47, 48, 50 | startConversation, sendMessage, listMessages, createPlan, revisePlan, getPlan, listPlans | Langkah 6, T07 dan P01–P15. Bukti alat nyata, sumber dan jalur manual |
| D2 · Persetujuan dan pembatalan | 42, 43, 49, 51 | decide, findDecision, startJob, readJob, cancelJob | Langkah 7–8, T05–T06. Satu keputusan dan nol tindakan luar |
| E1 · Riwayat dan perbandingan | 53, 54, 58 | recordOutcome, getOutcome | Langkah 9, P16. Periode sama dan pelaksanaan terkonfirmasi |
| E2 · Memori dan koreksi | 52, 55, 56, 57, 59, 60 | correctOutcome, listMemories, setPreferences, forget | Langkah 9–10, T08 dan P17–P19. Koreksi mengganti kontribusi, pencabutan dihormati |
| Pengalaman dan integrasi | 61, 62, 65 | [Alur lintas layar](../ui/perjalanan.md), kontrak dan data aktual | Langkah 1–10 pada browser dengan penyimpanan nyata dan dua sesi |
| Angka, agen, performa, pengguna | 63, 64, 66, 67 | Perbandingan independen, model berizin, pengukuran perangkat dan bukti persetujuan | T07, T09–T10 dan [ukuran manfaat](../BRD.md). Pisahkan hasil laboratorium dan pengguna |
| Rilis dan kompetisi | 68, 69 | readiness, adminHealth, [runbook](../operations/runbook.md) dan [rubrik](../competition/README.md) | T11, versi rilis, akses juri, enam kiriman dan rekaman pemulihan |

**Cakupan yang belum dijamin oleh judul issue.** T12 dan requestDeletion, layar admin, persetujuan dukungan, verifikasi usaha lanjutan, editor laporan dan ekspor perlu diperiksa terhadap isi issue terkait sebelum dijadwalkan. Pemeriksaan teknis pada matriks tidak memperluas lingkup issue secara otomatis. Cari pekerjaan yang sama terlebih dahulu, lalu catat keputusan pada issue yang relevan atau usulkan tugas tersendiri.

## Bentuk bukti

| Kriteria | Revisi dan lingkungan | Masukan | Harapan | Hasil aktual | Status dan lokasi bukti |
|---|---|---|---|---|---|
| C1 · contoh format | Aplikasi belum diuji | 90 terjual, 100 dibeli | Rp1.145.000 | Belum diukur di browser | NOT TESTED. Perhitungan acuan tersedia di [PLD](../PLD.md) |

Gunakan baris baru bila rumus, versi data, izin atau implementasi berubah. Untuk bug, tautkan kasus terkecil yang gagal sebelum perbaikan serta hasil setelah perbaikan. Catatan kelulusan skema tidak menggantikan permintaan API yang benar-benar dijalankan.
