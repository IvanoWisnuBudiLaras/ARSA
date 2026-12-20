# Urutan 67 issue produk ARSA

Pemetaan 20 Desember 2026 dari bagian Dependensi setiap issue. Klik judul untuk melihat kriteria dan status terkini. Wajib menunjukkan prasyarat memulai. Integrasi menunjukkan sambungan yang harus dibuktikan sebelum hasil akhir diterima. Tanda — berarti tidak tercantum prasyarat pada kolom itu.

Urutan di bawah konservatif untuk menyelesaikan seluruh sambungan. Pekerjaan rancangan dapat dimulai lebih awal jika kolom wajib terpenuhi. Tiap kelompok bisa dibagi sesuai kapasitas tim. Gunakan [alur tim](README.md) saat menambah atau mengoreksi dependensi.

## Kelompok 1

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#3 CORE-02 Design System dan Application Shell](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/3) | — | — |
| [#6 CORE-04 UI Login dan Registrasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/6) | — | — |

## Kelompok 2

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#4 CORE-01 Inisialisasi SvelteKit, FastAPI dan Struktur Modular Monolith](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/4) | #3 | — |
| [#11 A-02 UI Profil dan Kondisi Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/11) | — | #3 |
| [#12 A-03 UI Impor Dokumen](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/12) | — | #3 |
| [#13 A-04 UI Business Digital Twin](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/13) | — | #3 |
| [#20 B-01 UI Risk Intelligence](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/20) | — | #3 |
| [#21 B-02 UI Detail dan Kredibilitas Risiko](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/21) | — | #3 |
| [#22 B-03 UI Peringatan Dini](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/22) | — | #3 |
| [#30 C-01 UI Ruang Kerja Simulasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/30) | — | #3 |
| [#31 C-02 UI Parameter Simulasi Interaktif](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/31) | — | #3 |
| [#32 C-03 UI Perbandingan Strategi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/32) | — | #3 |
| [#40 D-01 UI Interaksi AI](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/40) | — | #3 |
| [#41 D-02 UI Rencana Tindakan Agen](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/41) | — | #3 |
| [#42 D-03 UI Persetujuan Pengguna](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/42) | — | #3 |
| [#43 D-04 UI Progres Eksekusi Agen](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/43) | — | #3 |
| [#52 E-01 UI Memori Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/52) | — | #3 |
| [#53 E-02 UI Riwayat Keputusan Pengguna](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/53) | — | #3 |
| [#54 E-03 UI Evaluasi Rekomendasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/54) | — | #3 |

## Kelompok 3

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#5 CORE-03 Navigasi dan Responsive Layout](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/5) | #3 | #4 |
| [#7 CORE-05 Database, Autentikasi dan Session](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/7) | #6, #4 | — |
| [#8 CORE-06 Shared API Contracts dan Module Registry](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/8) | #4 | — |

## Kelompok 4

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#9 CORE-07 Shared Services, Events dan Background Jobs](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/9) | #8 | #7 |
| [#10 A-01 UI Onboarding Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/10) | — | #3, #5 |
| [#23 B-04 Pengumpulan Informasi Eksternal](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/23) | #20 | #8 |
| [#33 C-04 Deterministic Financial Engine](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/33) | #30, #31 | #8 |
| [#44 D-05 AI Provider Abstraction](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/44) | #40 | #8 |
| [#55 E-04 Persistent Business Memory](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/55) | #52 | #7, #8 |
| [#61 F-02 Finalisasi Konsistensi UI/UX dan Mobile Experience](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/61) | — | #5, #13, #20, #32, #42, #54 |

## Kelompok 5

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#14 A-05 Sistem Profil dan Karakteristik Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/14) | #10, #11 | #7, #8 |
| [#15 A-06 Impor Excel, CSV, PDF dan Gambar](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/15) | #12 | #9 |
| [#24 B-05 Ekstraksi dan Klasifikasi Ancaman](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/24) | #20 | #23 |
| [#25 B-06 Verifikasi Kredibilitas Informasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/25) | #21 | #23 |
| [#35 C-06 Simulasi Penurunan Pendapatan](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/35) | #33 | — |
| [#37 C-08 Simulasi Ketahanan Kas dan Utang](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/37) | #33 | — |
| [#45 D-06 Agent Runtime dan Tool Registry](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/45) | #40 | #44, #7 |
| [#56 E-05 Memory Retrieval](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/56) | #52 | #55 |

## Kelompok 6

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#16 A-07 Ekstraksi dan Normalisasi Data](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/16) | #12 | #15, #14 |
| [#17 A-08 Pemetaan Kondisi Finansial dan Operasional](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/17) | #13 | #14 |
| [#46 D-07 Task Planning dan Decomposition](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/46) | #41 | #45 |
| [#50 D-11 Agentic UI dan Dynamic Workspace](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/50) | #41, #42 | #45 |

## Kelompok 7

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#18 A-09 Indikator Kesehatan Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/18) | #13 | #17 |
| [#26 B-07 Analisis Relevansi Risiko terhadap Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/26) | #20 | #17, #24 |
| [#36 C-07 Simulasi Gangguan Pemasok](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/36) | #33 | #17 |

## Kelompok 8

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#19 A-10 Integrasi dan Pengujian Business Digital Twin](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/19) | #10, #11, #13, #14, #17, #18 | #7, #8 |
| [#27 B-08 Penilaian Dampak dan Tingkat Risiko](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/27) | #20, #21 | #25, #26, #33 |

## Kelompok 9

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#28 B-09 Monitoring Otomatis dan Notifikasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/28) | #22 | #27, #9 |
| [#29 B-10 Integrasi dan Pengujian Risk Intelligence](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/29) | #20, #21, #23, #24, #25, #26, #27 | #17, #7, #8, #33 |
| [#34 C-05 Simulasi Perubahan Harga dan Biaya](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/34) | #33 | #27 |
| [#47 D-08 Reasoning Berbasis Kondisi Usaha](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/47) | #40 | #45, #17, #27 |

## Kelompok 10

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#38 C-09 Optimasi Alternatif Strategi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/38) | #32, #33 | #34 |
| [#39 C-10 Integrasi dan Pengujian Counterfactual Simulation](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/39) | #30, #31, #32, #34 | #27, #14, #8 |
| [#48 D-09 Penyusunan Strategi Pemulihan](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/48) | #41 | #47, #34 |
| [#63 F-03 Verifikasi Akurasi Kalkulasi dan Simulasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/63) | #61 | #17, #27, #33, #34 |

## Kelompok 11

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#49 D-10 Human Approval dan Action Execution](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/49) | #42 | #48, #7 |

## Kelompok 12

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#51 D-12 Integrasi dan Pengujian Autonomous Recovery Agent](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/51) | #40, #41, #42, #44, #45, #47, #48, #49 | #14, #27, #34, #7 |
| [#58 E-07 Evaluasi Keberhasilan Strategi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/58) | #53, #54 | #49 |

## Kelompok 13

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#57 E-06 Pembelajaran Preferensi Pengguna](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/57) | #52, #54 | #55, #58 |
| [#59 E-08 Koreksi dan Konsolidasi Memori](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/59) | #52, #54 | #55, #56, #58 |
| [#64 F-04 Verifikasi Kemampuan Agentic AI](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/64) | #61 | #51 |
| [#66 F-06 Optimasi Performa dan Konsumsi Token](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/66) | #61 | #51, #39 |

## Kelompok 14

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#60 E-09 Integrasi dan Pengujian Continuous Learning](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/60) | #52, #53, #54, #55, #56, #57, #58, #59 | #49, #7 |

## Kelompok 15

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#62 F-01 Integrasi Seluruh Modul ARSA](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/62) | #61 | #7, #8, #19, #29, #39, #51, #60 |

## Kelompok 16

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#65 F-05 Pengujian End-to-End Seluruh Alur Pengguna](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/65) | #61 | #62 |
| [#67 F-07 Validasi Menggunakan Kasus UMKM Nyata](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/67) | #61 | #62 |

## Kelompok 17

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#68 F-08 Deployment dan Production Smoke Test](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/68) | #61, #63, #64, #65 | #7 |

## Kelompok 18

| Issue dan hasil | Wajib | Integrasi |
|---|---|---|
| [#69 F-09 Finalisasi Demo dan Submission Kompetisi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/69) | #61 | #63, #64, #65, #68 |
