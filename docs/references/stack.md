# Pemilihan teknologi

Tim menilai kandidat berdasarkan kebutuhan [alur demo](../PRD.md), biaya operasi, kemudahan kerja berempat dan [batas deployment](../TSD.md). PostgreSQL menjadi target data bersama. Pilihan antarmuka dan penyedia layanan masih perlu dibuktikan. Untuk harga, data pasar dan publikasi risiko, gunakan [katalog rujukan](harga.md). Tautan mengarah ke dokumentasi resmi untuk pemeriksaan versi saat implementasi.

| Kandidat | Keputusan dan alasan |
|---|---|
| [SvelteKit](https://svelte.dev/docs/kit/adapter-static), [Svelte 5](https://svelte.dev/docs/svelte/overview), [TypeScript](https://www.typescriptlang.org/docs/) | Usulkan untuk formulir reaktif dan kontrak bertipe. Gunakan rute statis untuk demo dengan API terpisah. Periksa dukungan adapter dan prerender pada build |
| [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/sveltekit), [Bits UI](https://bits-ui.com/docs/getting-started) | Mulai dengan CSS dan kontrol native. Tambahkan utilitas bila pola berulang. Uji dukungan Svelte 5, keyboard dan fokus sebelum mengadopsi dialog Bits UI |
| [FastAPI](https://fastapi.tiangolo.com/tutorial/bigger-applications/), [Python](https://docs.python.org/3/library/decimal.html) | Usulkan untuk validasi API dan satu sumber logika numerik. Gunakan integer dan Decimal. Perhitungkan biaya proses Python dan durasi permintaan |
| [Google ADK](https://google.github.io/adk-docs/agents/models/) | Tunda sampai orkestrasi sederhana terbukti kurang. Uji kesetaraan skema alat dan perilaku sesi dengan provider kedua sebelum mengadopsi |
| [Gemini API](https://ai.google.dev/gemini-api/docs/function-calling) | Kandidat pertama di balik adapter. Batasi konteks, ukur biaya per rencana dan cek aturan data, kuota serta ketersediaan regional. Sediakan implementasi tiruan untuk tes kontrak |
| [PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | Gunakan untuk pengujian integrasi dan penyimpanan bersama persisten. Biaya tambahan mencakup migrasi, koneksi dan cadangan. Uji kebijakan per baris dengan peran aplikasi |
| [Polars](https://docs.pola.rs/), [NumPy](https://numpy.org/doc/stable/) | Tunda sampai pengukuran menunjukkan impor tabel atau simulasi massal lambat. Periksa ukuran paket dan memori. Hindari float untuk pembukuan |
| [OR-Tools](https://developers.google.com/optimization) | Gunakan hanya jika enumerasi opsi kecil tidak lagi cukup untuk batas stok, modal dan jadwal. Uji waktu solusi serta kasus tanpa solusi |
| [Apache ECharts](https://echarts.apache.org/handbook/en/get-started/) | Tunda sampai tabel tidak cukup untuk menjelaskan tren. Ukur ukuran bundle dan sediakan tabel aksesibel |
| [Pytest](https://docs.pytest.org/en/stable/), [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro) | Aktifkan bertahap saat ada rumus, interaksi klien dan alur lintas layar. Batasi browser CI awal pada alur utama untuk menghemat waktu |
| [GitHub Actions](https://docs.github.com/en/actions) | Pakai workflow yang tersedia untuk PR dan main. Periksa kuota runner sebelum memperluas matriks |
| [pnpm](https://pnpm.io/installation), [uv](https://docs.astral.sh/uv/) | Usulkan ketika paket pertama dibuat. Kunci versi runtime dan dependensi, lalu uji instalasi bersih dengan lockfile di komputer tim dan runner |

## Uji pilihan antarmuka dengan pekerjaan yang sama

[Issue inisialisasi](https://github.com/IvanoWisnuBudiLaras/ARSA/issues/4) masih menyebut SvelteKit. Selaraskan issue bersama tim sebelum menggantinya. Bandingkan SvelteKit dengan [React](https://react.dev/) dan [Vite](https://vite.dev/) menggunakan satu percakapan panjang, satu tabel yang dapat disunting dan satu grafik. Catat ukuran unduhan, waktu tampil, kemudahan pengujian, aksesibilitas, dukungan editor dan memori setelah panel ditutup. Pekerjaan backend utama tetap direncanakan di server pemilik.

- [TanStack Virtual](https://tanstack.com/virtual/latest/docs/introduction) dapat membantu daftar panjang dan tabel dua arah. Uji tinggi baris yang berubah serta fokus keyboard sebelum mengadopsinya.
- [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/guide/hosting) dan [Next.js](https://nextjs.org/docs/app/getting-started/deploying) relevan jika fungsi server sisi web benar-benar dibutuhkan. Uji jalur sesi dan biaya. Hindari dua implementasi aturan hitung.
- [Siklus hidup editor Tiptap](https://tiptap.dev/docs/editor/api/editor) memberi contoh cara melepas editor. Ukur retensi dokumen sesudah ditutup. Periksa lisensi fitur ekspor dan kebutuhan penyimpanan sebelum memilih editor.

Sebelum menyetujui stack, buktikan satu build bersih, kompatibilitas runtime dengan hosting, dan satu simulasi identik tanpa akses model. Catat versi yang diuji di PR. Belum ada pengujian kompatibilitas paket aplikasi.
