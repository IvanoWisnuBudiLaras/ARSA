# ADR 0002 — Pemilihan Next.js untuk antarmuka web ARSA

Status diterima · 20 Desember 2026 · Tim ARSA

## Konteks

Pada `docs/references/stack.md` dan `docs/TSD.md` versi awal, SvelteKit dicatat sebagai kandidat antarmuka web dengan backend Python (FastAPI). Pada 20 Desember 2026, tim menyepakati pilihan framework frontend sebelum implementasi berlanjut agar seluruh anggota bekerja pada satu stack yang sama.

## Keputusan

ARSA menggunakan **Next.js (App Router, TypeScript)** untuk antarmuka web (`web/`), dan tetap menggunakan **Python (FastAPI)** untuk layanan backend. Konfigurasi awal memakai ekspor statis (`output: 'export'`) agar ringan, mudah di-deploy, dan tidak mencampurkan logika domain atau kunci provider di klien. Aturan pemisahan tanggung jawab agen dan program pada [ADR 0001](0001-batas-agen.md) tetap berlaku penuh.

## Alternatif

- **SvelteKit**: tetap kuat untuk form reaktif ringan, namun tim memilih Next.js karena kesepakatan dan kesiapan bersama tim.
- **TanStack Start / Angular**: dipertimbangkan dalam diskusi tim, namun tidak dipilih agar fokus pengerjaan sebelum batas waktu kompetisi tetap ramping.

## Alasan

Kesepakatan tim menggunakan Next.js mempercepat pengembangan paralel lintas empat anggota, memudahkan perekrutan dan review komponen React/TypeScript, serta tetap menjaga pemisahan tegas antara UI dan kalkulasi deterministik di backend Python.

## Konsekuensi

- Kerangka `web/` untuk **CORE-02 (#3)** dimigrasikan ke Next.js dengan mempertahankan seluruh token DSD, komponen aksesibel, kontrak data, fixture terisolasi (`tests/fixtures/core-02/`), dan uji Vitest.
- Setelah PR dokumentasi aktif (**PR #77**) di-merge ke `main`, `docs/references/stack.md`, `docs/TSD.md`, serta deskripsi issue **#4 (`CORE-01`)** perlu diselaraskan agar merujuk Next.js sebagai stack frontend yang diterima.
