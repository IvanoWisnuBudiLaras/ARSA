# Sistem desain ARSA

Status usulan · Versi 0.1 · Penanggung jawab Tim ARSA · Diperbarui 17 Desember 2026

Perancang dan pengembang membantu pemilik UMKM menjawab tiga pertanyaan di ponsel. Apa yang berubah? Berapa uang yang tersisa? Apa yang bisa saya lakukan?

## Urutan layar

Mulai dari satu ringkasan keputusan. Contoh judul **Uang belanja kurang Rp30.000 dari batas aman**. Di bawahnya tampilkan periode, penyebab, keyakinan dan tombol **Bandingkan pilihan**. Tampilkan sumber, rincian rumus dan riwayat saat diminta. Pakai satu tabel untuk membandingkan opsi. Hindari kartu terpisah yang memaksa pengguna mengingat angka antarlayar.

Navigasi utama berisi **Usaha**, **Risiko** dan **Rencana**. Simulasi terbuka dari risiko terkait. Tombol kembali mempertahankan draf. Sebelum menyimpan keputusan, tampilkan usaha, periode, perubahan, biaya, asumsi dan pilihan **Ubah**, **Tolak**, **Setujui rencana**.

## Aturan visual

- Gunakan sans-serif sistem, teks isi 16 px dengan tinggi baris 1,5, judul 24 px dan angka utama 32 px. Gunakan angka tabular rata kanan, format Indonesia dan tanda perubahan eksplisit.
- Gunakan latar putih, teks #17212B, aksi #075985, stabil #166534, waspada #92400E, kritis #991B1B dan informasi belum lengkap #475569. Sertakan label dan ikon. Uji kontras teks normal minimal 4,5 banding 1.
- Mulai dengan satu kolom pada 320 px, tepi 16 px dan jarak kelipatan 4 px. Pada lebar 768 px ke atas, sejajarkan input dengan hasil bila muat. Susun ulang per baris di layar sempit. Pertahankan target sentuh minimal 44 × 44 px, fokus terlihat dan urutan keyboard logis.
- Tampilkan acuan, opsi dan garis cadangan pada skala sama. Sertakan nilai teks dan tabel yang bisa dibaca pembaca layar. Bedakan rentang prediksi dari data observasi menggunakan pola dan label.

## Interaksi dan pemulihan

Masukan harga dan volume memiliki satuan, batas, isian angka dan tombol pulihkan acuan. Perbarui perbandingan setelah validasi. Abaikan respons lama jika input sudah berubah. Bacakan hasil akhir melalui wilayah status. Pisahkan tindakan menghitung dari persetujuan.

| Kondisi | Respons |
|---|---|
| Memuat | Pertahankan ruang hasil dan tandai angka lama sebagai belum diperbarui. Blokir persetujuan |
| Kosong | Sebut satu data yang diperlukan dan buka isian terkait |
| Gagal | Pertahankan draf, jelaskan penyebab dengan bahasa usaha dan tawarkan coba lagi atau hitung manual |
| Berhasil | Konfirmasi tindakan dan periode. Tampilkan rencana tersimpan serta status pelaksanaan terpisah |

## Registri komponen agen

Klien memetakan tipe dan versi ke komponen lokal. Server dan klien memvalidasi skema tertutup, panjang teks, nilai enumerasi, versi dan hak akses. Ambil angka dari hasil program berdasarkan ID terotorisasi.

| Tipe versi 1 | Properti yang diizinkan | Interaksi lokal |
|---|---|---|
| RiskSummary | risk_id | Buka sumber atau bandingkan |
| ScenarioComparison | simulation_id, option_ids | Ubah asumsi atau pulihkan acuan |
| PlanReview | plan_id, revision | Buka dialog konfirmasi manusia |

Tolak HTML, skrip, URL arbitrer, handler, properti asing dan tipe tak dikenal. Jika validasi gagal, tampilkan ringkasan teks aman dan navigasi manual. Agen tidak dapat menyetujui rencana. Komposisi layar dinamis lanjutan menunggu [kriteria inti](../PRD.md).
