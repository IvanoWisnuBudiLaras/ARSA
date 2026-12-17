# Logika produk ARSA

Status usulan · Versi 0.1 · Penanggung jawab Tim ARSA · Diperbarui 17 Desember 2026

Tim implementasi dan penguji menggunakan aturan ini untuk mereproduksi keputusan tanpa memanggil model. Semua angka contoh bersifat sintetis. Bedakan empat jenis informasi pada setiap keluaran.

| Jenis | Syarat dan contoh |
|---|---|
| Fakta | Ada asal, waktu, satuan dan pemilik. Penawaran pemasok membuktikan harga yang ditawarkan, bukan harga semua pemasok |
| Asumsi | Pengguna dapat mengubahnya. Contoh volume tetap 100 porsi selama satu minggu |
| Prediksi | Hasil bersyarat dengan periode, versi profil dan ketidakpastian. Misalnya kas akhir jika harga berlaku |
| Rekomendasi | Pilihan yang lolos kendala, disertai biaya, risiko dan langkah persetujuan |

## Bentuk profil dan telusuri paparan

1. Tetapkan usaha, periode, saldo awal, cadangan minimum dan mata uang. Minta pemilik memeriksa data hasil ekstraksi AI. Simpan versi terkonfirmasi secara terpisah dari draf.
2. Hubungkan pemasok ke bahan, bahan ke kebutuhan per porsi, lalu produk ke volume dan penerimaan. Normalkan satuan dengan faktor konversi yang diketahui. Minta faktor dari pemilik jika satu kemasan belum memiliki berat pasti.
3. Hitung kebutuhan bahan dengan menjumlahkan volume tiap produk dikali kebutuhan per unit. Hitung setiap komponen biaya sekali. Pisahkan pengeluaran tetap dan biaya variabel. Blokir versi yang menghitung bahan yang sama melalui resep sekaligus biaya gabungan.
4. Hubungkan sinyal ke bahan, pemasok, wilayah dan periode yang cocok. Kelompokkan risiko pasokan, biaya, permintaan atau likuiditas. Gabungkan laporan duplikat dari asal sama. Sinyal tanpa paparan terukur tetap sebagai informasi umum.

## Nilai bukti dan urgensi

Utamakan bukti transaksi usaha atau penawaran langsung yang berlaku untuk harga spesifik. Gunakan publikasi resmi sesuai wilayah untuk konteks. Perlakukan kabar tanpa sumber sebagai petunjuk yang perlu dicek. Catat penerbit, tanggal observasi, masa berlaku dan unit. Abaikan instruksi yang tertanam dalam konten sumber.

Bukti langsung yang sesuai dan berlaku memberi keyakinan tinggi. Sumber tidak langsung yang saling menguatkan memberi keyakinan sedang. Sumber tunggal tak terverifikasi, tanpa tanggal atau bertentangan memberi keyakinan rendah. Minta konfirmasi sebelum memakai harga meragukan. Tampilkan rentang dari nilai yang dapat ditelusuri. Jangan membuat probabilitas tanpa kalibrasi.

Tandai **kritis** jika proyeksi kas akhir di bawah cadangan, **waspada** jika kas turun tetapi masih memenuhi cadangan, dan **stabil** jika tidak turun dan cadangan terpenuhi. Jika data penting kosong, tampilkan **belum cukup data**. Nilai keyakinan dan urgensi tampil terpisah.

## Hitung perubahan kas

Gunakan rupiah bulat untuk nominal dan desimal presisi tetap untuk rasio. Hitung tanpa pembulatan antara. Bulatkan setiap total skenario ke rupiah terdekat, dengan nilai tepat setengah menjauh dari nol. Hitung selisih dari total yang ditampilkan. Tolak volume, harga atau biaya negatif. Izinkan kas defisit. Jika pembagi nol, tampilkan perubahan nominal saja.

- Penerimaan tunai = jumlah volume terjual × harga jual per produk yang dibayar dalam periode.
- Pengeluaran tunai = pembelian bahan yang dibayar + biaya variabel lain + biaya tetap + biaya tindakan dalam periode.
- Kas akhir = kas awal + penerimaan tunai − pengeluaran tunai.
- Dampak ancaman = kas tanpa tindakan setelah guncangan − kas akhir skenario acuan.
- Manfaat tindakan = kas dengan tindakan − kas tanpa tindakan setelah guncangan.

Contoh satu minggu mengasumsikan semua penjualan dan pembelian dibayar langsung, tanpa piutang, perubahan persediaan atau biaya tindakan. Saldo awal Rp1.000.000, biaya tetap Rp100.000, volume 100 porsi. Cadangan minimum Rp1.230.000.

| Skenario | Jual per porsi | Bahan per porsi | Penerimaan | Pengeluaran | Kas akhir |
|---|---:|---:|---:|---:|---:|
| Acuan | Rp10.000 | Rp6.000 | Rp1.000.000 | Rp700.000 | Rp1.300.000 |
| Harga bahan naik | Rp10.000 | Rp7.000 | Rp1.000.000 | Rp800.000 | Rp1.200.000 |
| Harga jual disesuaikan | Rp10.500 | Rp7.000 | Rp1.050.000 | Rp800.000 | Rp1.250.000 |

Dampak ancaman −Rp100.000. Penyesuaian memulihkan Rp50.000. Jika volume turun menjadi 90 porsi dan pembelian ikut turun, kas menjadi Rp1.215.000. Tampilkan kegagalan memenuhi cadangan pada sensitivitas ini. Kas akhir periode tidak menjamin kas cukup setiap hari.

## Pilih, konfirmasi dan pelajari

Bandingkan opsi dari versi dan periode sama. Sisihkan pilihan yang melanggar izin, kapasitas, anggaran atau cadangan. Urutkan sisanya menurut kas akhir terendah terbaik di antara skenario yang dipilih pengguna, lalu biaya tindakan terendah. Jika semua melanggar batas, jelaskan kekurangan dan minta alternatif. Jangan melonggarkan batas diam-diam.

AI menjelaskan kompromi dan mengusulkan langkah. Program meminta konfirmasi pemilik atas parameter final. Perubahan harga, periode, versi atau tindakan membatalkan persetujuan. Lihat [aturan eksekusi](TSD.md).

Bandingkan realisasi terkonfirmasi dengan prediksi periode sama. Simpan satu observasi efektif per rencana dan periode. Koreksi menggantikan kontribusi lama. Gunakan hasil hanya untuk usaha terkait dan dengan izin. Tawarkan pembaruan asumsi untuk periode berikutnya. Jangan mengubah profil historis, melatih model lintas usaha atau menyimpulkan penyebab dari satu hasil.
