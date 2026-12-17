# Gate kualitas ARSA

Pemilik issue memilih gate sebelum implementasi. A dan F berlaku untuk setiap PR. Tambahkan B–E sesuai bagian yang berubah. Perubahan lintas modul dapat memerlukan lebih dari satu gate. Peninjau menilai kriteria dari hasil teramati.

| Gate | Berlaku untuk | Syarat dan bukti |
|---|---|---|
| A · Kesiapan issue | Semua tugas | Tujuan pengguna, lingkup, referensi, dependensi wajib dan integrasi, fixture, hasil terukur serta bukti yang diminta tersedia sebelum mulai |
| B · UI | Layar dan interaksi | DSD, browser nyata, ukuran dan keadaan relevan, screenshot serta hasil interaksi. Persetujuan UI mendahului implementasi sistem terkait |
| C · Sistem | Kode dan data | Lint, tipe, build, unit, kontrak, penanganan gagal serta persistensi bila relevan. Sertakan uji regresi bug |
| D · Integrasi | Batas antarmodul | Tunjukkan permintaan, respons dan keadaan tersimpan pada jalur sukses dan gagal dengan implementasi nyata |
| E · Agen | Model, alat, izin atau memori | Buktikan pemilihan alat, argumen, perubahan keadaan, penolakan, pemulihan dan biaya melalui [evaluasi agen](AGENT-EVALUATION.md) |
| F · Merge | Semua PR | Satu PR dengan Closes dan nomor aktual, bukti sesuai revisi, semua kriteria terpenuhi, risiko dan keterbatasan dicatat, jurnal ditambah dan reviewer menyetujui |

## Telusuri bukti

Gunakan satu baris per kriteria dalam [template PR](../../.github/pull_request_template.md). Contoh pemetaan untuk simulasi berikut belum merupakan hasil tes.

| Sumber | Issue | Perubahan yang diharapkan | Pemeriksaan dan bukti |
|---|---|---|---|
| [BRD · Angka tepercaya](../BRD.md), [PRD C1](../PRD.md), [PLD](../PLD.md) | [C-05](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/34) | Hitung alternatif dari acuan yang sama | Bandingkan Rp1.200.000 dan Rp1.250.000 terhadap data acuan. Cantumkan file, ID tes, SHA, hasil aktual dan tautan run di PR |

Bedakan UI dengan fixture, sistem dengan data uji, integrasi nyata dan E2E. Issue UI dapat selesai dengan fixture dan persetujuan. Fitur lengkap memerlukan integrasi nyata yang berhasil. Jangan menutup kriteria hanya dengan cakupan kode atau screenshot.

## Putuskan kelayakan merge

Gunakan [status dan kode keluar](README.md). FAIL, BLOCKED dan NOT TESTED pada gate wajib menahan merge. Untuk pengecualian, dokumentasikan alasan, risiko, persetujuan manusia dan tindak lanjut dalam PR serta jurnal. Pertahankan status aktual. Gunakan NOT APPLICABLE hanya untuk bagian di luar lingkup.

Jangan menghapus atau memperlemah assertion, mengabaikan exit code, menyembunyikan kegagalan, menambahkan skip tanpa syarat, atau menyesuaikan ekspektasi demi meluluskan tes. Tautkan perubahan angka acuan ke perubahan kebutuhan yang disetujui. Uji ulang setelah revisi. Jangan gunakan isi jurnal sebagai bahan review agen.
