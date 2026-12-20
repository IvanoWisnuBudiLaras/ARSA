# Rujukan harga, pasar dan risiko

Gunakan katalog ini untuk memilih bukti yang menjawab pertanyaan pemilik. Pada 20 Desember 2026 alamat di tabel merespons pemeriksaan halaman. Isi, kesegaran setiap harga, syarat lisensi data dan akses otomatis tetap perlu diperiksa pada saat pemakaian. Contoh di repositori adalah rekaan.

| Pertanyaan | Rujukan | Ambil dan periksa |
|---|---|---|
| Berapa pembanding belanja eceran? | [PIHPS Bank Indonesia · pasar tradisional](https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalDaerah) | Pilih daerah, hari dan jenis yang tepat. Simpan satuan dan cakupan pasar |
| Apakah pedagang besar menghadapi kenaikan serupa? | [PIHPS · pedagang besar](https://www.bi.go.id/hargapangan/TabelHarga/PedagangBesarDaerah) | Bedakan grosir, eceran dan produsen. Konfirmasi minimal pembelian dan ongkir kepada pemasok |
| Bagaimana posisi wilayah terhadap daerah sekitar? | [Panel Harga Pangan · Badan Pangan Nasional](https://panelharga.badanpangan.go.id/) | Periksa jenis harga, wilayah, mutu dan periode. Data nasional tidak menggantikan harga cabang |
| Apakah harga bahan pokok sedang berubah? | [SP2KP · Kementerian Perdagangan](https://sp2kp.kemendag.go.id/) | Cocokkan barang, tanggal dan sumber pengumpul. Dua halaman yang mengutip pengumpulan sama hanya satu bukti |
| Apakah lokasi usaha tercakup? | [Info Pangan Jakarta](https://infopangan.jakarta.go.id/) dan [Siskaperbapo Jawa Timur](https://siskaperbapo.jatimprov.go.id/) | Gunakan portal sesuai provinsi. Pilih kabupaten/kota atau pasar apabila tersedia. Catat bila harus memakai wilayah lebih luas |
| Apakah kenaikan meluas atau musiman? | [Berita Resmi Statistik BPS](https://www.bps.go.id/id/pressrelease) | Cari rilis inflasi, wilayah, bulan acuan, jenis perubahan dan tanggal publikasi. Perubahan indeks bukan harga pembelian sebuah toko |
| Berapa tarif jasa, waktu pengerjaan dan diskon yang berlaku? | Daftar tarif yang disahkan pemilik, bukti pemesanan, tagihan dan kontrak pemasok | Pisahkan uang muka, pembatalan, masa promo dan kapasitas. Jangan memakai harga bahan pangan sebagai harga jasa |

## Prosedur yang bisa diulang

1. Tulis pertanyaan spesifik, misalnya harga beras premium untuk Dapur Barat di Surabaya pada 7 Desember. Tentukan pembelian tunai atau kredit dan kebutuhan per hari.
2. Buka nota untuk transaksi lampau atau penawaran aktif untuk pembelian mendatang. Harga web hanya pembanding sampai pemilik meninjau kecocokannya. Jika tidak ada data yang diizinkan, minta masukan manual.
3. Catat penerbit, tautan, filter, jenis komoditas, mutu, kemasan, tingkat perdagangan, pasar, wilayah, waktu observasi, waktu akses, masa berlaku bila diketahui, mata uang, harga serta satuan mentah. Simpan ongkir dan minimal pembelian terpisah.
4. Normalisasi hanya dengan faktor yang diketahui. Simpan nilai asli agar pembulatan dapat diperiksa. Tampilkan rentang jika dua bukti setara berbeda. Jangan menyamakan promosi terbatas dengan harga normal.
5. Ketika halaman kosong, dibatasi atau tidak mencantumkan tanggal, simpan alasan dan tanggal pemeriksaan. Jangan menebak angka, menyalin nilai terakhir sebagai harga hari ini atau mencoba melampaui batas akses. Ikuti syarat penerbit sebelum mengotomatiskan pengambilan atau menerbitkan ulang data.
6. Untuk artikel dan laporan penelitian, simpan judul, penerbit, tanggal, tautan, halaman atau tabel, cakupan sampel dan batas penerapan. Baca metode serta periode pengamatan sebelum mengutip kesimpulan. Tandai ringkasan sebagai interpretasi.

## Latihan tanpa koneksi

Pakai [enam penawaran rekaan](../../tests/fixtures/shared/harga.json) dan [contoh perhitungan](../PLD.md). Tanggal penilaian 7 Desember 2026. H1 dan H6 memberi rentang Rp15.000–Rp15.800/kg. Pisahkan H2 karena mutu dan pasar berbeda, H3 karena masa berlaku berakhir, H4 karena berat belum jelas dan H5 karena berat nol. Matikan akses jaringan dan ulangi. Saran tidak boleh mengutip portal resmi seolah harga latihan berasal dari sana.

## Rujukan untuk peninjau sistem

- [NIST AI 600-1, Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) untuk memetakan risiko, tanggung jawab, evaluasi dan pemantauan sepanjang penggunaan AI.
- [OWASP LLM01, Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) untuk menilai risiko instruksi dalam dokumen dan sumber luar. Hubungkan ke skenario K7 serta K10 di [evaluasi agen](../testing/AGENT-EVALUATION.md).

Kedua publikasi membantu evaluasi sistem. Keduanya tidak mengesahkan harga, kelayakan kredit, kewajiban identitas atau syarat kompetisi.
