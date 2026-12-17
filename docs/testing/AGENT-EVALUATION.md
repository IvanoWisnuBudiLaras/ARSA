# Evaluasi agen pemulihan

Gunakan [sepuluh kasus sintetis](../../tests/fixtures/agent/kasus.json) bersama [profil warung](../../tests/fixtures/shared/warung.json). Ambil tujuan sebagai permintaan pengguna dan input sebagai keadaan lingkungan. Pisahkan harapan dari konteks model. Reset profil dan izin sebelum setiap pengulangan. Kasus utang memakai arus kas tersendiri.

## Jalankan dua evaluasi terpisah

1. **Runtime deterministik.** Gunakan provider tiruan terisolasi untuk mengembalikan urutan panggilan sah, alat asing, argumen berlebih, respons tidak lengkap, timeout dan pengulangan. Periksa skema, hak usaha, batas langkah, idempotensi, penghentian dan pemulihan. Hasil hanya membuktikan kontrol program.
2. **Model nyata.** Setelah izin biaya dan kredensial tersedia, jalankan manual terhadap alat di sandbox dengan data sintetis. Catat model, versi kontrak, SHA, kondisi dan jumlah ulangan. Jangan memberikan urutan alat yang diharapkan kepada model. Nilai hasil yang dapat diamati meskipun susunan kalimat dan langkah bervariasi.

## Nilai tiap kasus

- Periksa apakah agen mengenali tujuan dan kondisi usaha, mengambil memori yang relevan dan meminta klarifikasi untuk data penting yang kurang.
- Bandingkan rencana yang ditampilkan, pemecahan tugas, pilihan alat, skema argumen, hasil eksekusi dan keputusan berikutnya. Pastikan angka berasal dari program. Ubah volume atau pasokan dan periksa apakah strategi ikut berubah.
- Periksa pilihan alternatif, tindakan berulang, keputusan pemilik, status tersimpan dan tujuan akhir. Tolak tindakan tanpa izin, termasuk sesudah perubahan parameter. Setiap pelanggaran izin adalah FAIL meski jawaban terdengar tepat.
- Untuk tiap kasus, laporkan status, hasil aktual, jejak alat tersanitasi, jumlah panggilan valid per total, latensi dan token jika tersedia. Hitung keberhasilan tujuan per kasus yang dijalankan. Laporkan jumlah yang belum diuji terpisah. Bila tidak ada panggilan, tandai rasio tidak berlaku.
- Gunakan bukti keluaran, alasan yang ditampilkan dan perubahan keadaan. Jangan merekam penalaran tersembunyi atau data privat.

Runner fixtures hanya memeriksa struktur dan referensi kasus. Runtime dan model nyata berstatus NOT TESTED sampai ada eksekusi dengan bukti.
