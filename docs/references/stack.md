# Pemilihan teknologi

Tim menilai kandidat berdasarkan kebutuhan [alur demo](../PRD.md), biaya operasi, kemudahan kerja berempat dan [batas deployment](../TSD.md). Tim memilih Next.js dan Python FastAPI. PostgreSQL menjadi target data bersama. Penyedia model dan hosting web masih perlu diuji. Untuk harga, data pasar dan publikasi risiko, gunakan [katalog rujukan](harga.md). Tautan mengarah ke dokumentasi resmi untuk pemeriksaan versi saat implementasi.

| Kandidat | Keputusan dan alasan |
|---|---|
| [Next.js App Router](https://nextjs.org/docs/app) dan [TypeScript](https://www.typescriptlang.org/docs/) | Pilihan tim untuk web/. Gunakan [ekspor statis](https://nextjs.org/docs/app/guides/static-exports) dan React untuk interaksi. Hasil build web/out/ hanya berisi aset publik |
| [React](https://react.dev/) dan CSS | Gunakan kembali komponen serta token tampilan CORE-02. Muat editor dan grafik saat dibutuhkan. Uji aksesibilitas, fokus, gulir dan pemakaian memori |
| [FastAPI](https://fastapi.tiangolo.com/tutorial/bigger-applications/) dan [Python](https://docs.python.org/3/library/decimal.html) | Pilihan tim untuk API, sesi, otorisasi, perhitungan, orkestrasi AI dan penyimpanan. Gunakan integer rupiah dan Decimal untuk pecahan |
| [Google ADK](https://google.github.io/adk-docs/agents/models/) | Tunda sampai orkestrasi sederhana terbukti kurang. Uji kesetaraan skema alat dan perilaku sesi dengan provider kedua sebelum mengadopsi |
| [Gemini API](https://ai.google.dev/gemini-api/docs/function-calling) | Kandidat pertama di balik adapter. Batasi konteks, ukur biaya per rencana dan cek aturan data, kuota serta ketersediaan regional. Sediakan implementasi tiruan untuk tes kontrak |
| [PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | Gunakan untuk pengujian integrasi dan penyimpanan bersama persisten. Biaya tambahan mencakup migrasi, koneksi dan cadangan. Uji kebijakan per baris dengan peran aplikasi |
| [Polars](https://docs.pola.rs/), [NumPy](https://numpy.org/doc/stable/) | Tunda sampai pengukuran menunjukkan impor tabel atau simulasi massal lambat. Periksa ukuran paket dan memori. Hindari float untuk pembukuan |
| [OR-Tools](https://developers.google.com/optimization) | Gunakan hanya jika enumerasi opsi kecil tidak lagi cukup untuk batas stok, modal dan jadwal. Uji waktu solusi serta kasus tanpa solusi |
| [Apache ECharts](https://echarts.apache.org/handbook/en/get-started/) | Tunda sampai tabel tidak cukup untuk menjelaskan tren. Ukur ukuran bundle dan sediakan tabel aksesibel |
| [Pytest](https://docs.pytest.org/en/stable/), [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro) | Aktifkan bertahap saat ada rumus, interaksi klien dan alur lintas layar. Batasi browser CI awal pada alur utama untuk menghemat waktu |
| [GitHub Actions](https://docs.github.com/en/actions) | Pakai workflow yang tersedia untuk PR dan main. Periksa kuota runner sebelum memperluas matriks |
| [pnpm](https://pnpm.io/installation), [uv](https://docs.astral.sh/uv/) | Usulkan ketika paket pertama dibuat. Kunci versi runtime dan dependensi, lalu uji instalasi bersih dengan lockfile di komputer tim dan runner |

## Keputusan dan batas implementasi

[Keputusan tim dalam PR Next.js](https://github.com/IvanoWisnuBudiLaras/ARSA/pull/78) dan [issue inisialisasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/4) menjadi dasar. Jangan memulai kerangka web kedua. Next.js menghasilkan halaman awal di tahap build. Data privat dimuat setelah autentikasi dari FastAPI di server pemilik. Server Actions, middleware per permintaan dan rute dinamis yang memerlukan server Next.js tidak termasuk dalam ekspor statis. Jika kebutuhan berubah, tinjau ulang metode hosting sebelum mengubah arsitektur.

- Dari direktori web pada revisi yang berisi CORE-02, jalankan `npm ci`, `npm run check`, `npm test` dan `npm run build`. Periksa web/out, tautan internal, akses URL langsung, muat ulang dan keadaan saat API tidak tersedia. Berkas HTML yang ada belum membuktikan interaksi browser.
- Vercel kandidat hosting web. Untuk ekspor statis, gunakan root web, build npm run build dan direktori hasil out. Uji URL halaman bersih, origin API, cookie, HTTPS dan pemisahan preview. Jangan mengirim kunci penyedia model ke NEXT_PUBLIC_ atau menyertakan dokumen usaha saat build.
- Gunakan [TanStack Virtual](https://tanstack.com/virtual/latest/docs/introduction) hanya jika pengukuran daftar panjang membenarkannya. Uji tinggi baris dinamis serta fokus keyboard. [Siklus hidup Tiptap](https://tiptap.dev/docs/editor/api/editor) memberi contoh pelepasan editor. Verifikasi lisensi dan konsumsi memori sebelum adopsi.
- FastAPI harus tetap bisa menjalankan simulasi saat model mati. Bandingkan hasil API, angka di layar dan laporan pada input sama. Perubahan versi model perlu [evaluasi prompt](../testing/AGENT-EVALUATION.md) tersendiri.

Lihat [roadmap dan bukti per tahap](../development/roadmap.md). Catat versi instalasi aktual dan SHA di PR. Keputusan teknologi belum membuktikan layanan sudah aktif.
