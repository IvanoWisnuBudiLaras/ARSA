# Catatan Sesi — Perbaikan Review PR #80 (CORE-04)

- **Alias anggota / peran:** Antigravity (agen pengembang, mewakili pemilik tugas pada sesi lanjutan)
- **Agen / penyedia:** Antigravity CLI (Gemini)
- **Sesi:** `core-04-review-fix-20261221`
- **ID tugas:** `CORE-04` / Issue `#6` / PR `#80`

## 2026-12-21T07:13:00Z — Perbaikan UI-01 sampai UI-06, temuan Codex & CodeRabbit, serta verifikasi browser nyata

- **Konteks:** Menindaklanjuti review manusia `UI-01` s.d. `UI-06`, komentar review Codex P2 pada `AuthPageClient.tsx:52`, serta komentar review CodeRabbit pada PR `#80` (`feat/6-core-04-auth-ui`).
- **Instruksi manusia:** Lanjutkan tugas sebelumnya untuk menyelesaikan perbaikan, verifikasi, dan pembaruan PR yang masih tertunda.
- **Perubahan dan keputusan:**
  1. `web/src/lib/adapters/auth.ts`, `web/src/lib/contracts/auth.ts`, & `web/next.config.ts` — Memvalidasi skema payload challenge (202), sesi (200), dan error; menolak HTML/JSON rusak/objek kosong; memetakan kegagalan jaringan/timeout ke pesan Indonesia yang aman; memperlakukan `DELETE /session` 401 sebagai sesi sudah berakhir (`already_expired`); menambahkan fallback `Idempotency-Key`; memvalidasi `NEXT_PUBLIC_API_BASE_URL` (HTTPS atau jalur relatif satu origin, wajib `/v1` untuk absolut).
  2. `web/src/lib/utils/authController.ts`, `web/src/lib/utils/auth.ts`, & `web/src/app/AuthPageClient.tsx` — Memisahkan logika alur autentikasi ke controller yang dapat diuji; mengunci/membatalkan challenge lama ketika alamat email berubah dan mengabaikan respons usang; membedakan `CODE_EXPIRED` (bersihkan OTP dan challenge lalu arahkan minta kode baru) dari `CODE_INVALID` (pertahankan challenge); menjaga pencegahan submit ganda serta pemulihan tombol saat gagal/timeout.
  3. `web/src/app/keluar/page.tsx` & `docs/api/openapi.yaml` — Meminta konfirmasi eksplisit sebelum mencabut sesi, mengikat percobaan ulang pada target sesi, menyediakan tombol coba lagi bila pencabutan gagal karena jaringan, serta menyelaraskan kontrak `CODE_EXPIRED` dan `CODE_INVALID` pada `verifyContact` di OpenAPI dan `tests/fixtures/core-04/scenarios.json`.
  4. `web/src/lib/components/AppShell.tsx` & `web/src/lib/components/components.css` — Menampilkan aksi akun sesuai status sesi (`loading` / `authenticated` / `anonymous`), menandai tautan aktif dengan tepat (tidak menandai `Usaha` pada rute autentikasi), mengizinkan pembungkusan tautan pada lebar 320 px, menjaga target sentuh minimum dan `overflow-wrap: anywhere`.
  5. `web/src/tests/auth.test.ts`, `web/tests/auth.mjs`, & `scripts/quality/e2e.sh` — Menulis tes interaksi nyata controller dan adapter (validasi email, submit ganda, payload tidak valid, pergantian alamat & respons terlambat, `CODE_EXPIRED` vs `CODE_INVALID`, `GET`/`DELETE` sesi + CSRF + 401/jaringan), serta menambahkan skrip uji browser Chromium/Playwright `auth.mjs` ke `scripts/quality/e2e.sh`.
- **Bukti verifikasi sebelum commit:**
  - `npx tsc --noEmit`: lulus (`exit 0`).
  - `npx vitest run`: lulus (3 berkas tes, 37 tes; `src/tests/auth.test.ts` 19 tes).
  - `npm run build`: lulus (9 halaman statis diekspor: `/`, `/daftar`, `/keluar`, `/masuk`, `/rencana`, `/risiko`, `/_not-found`).
  - Uji browser Chromium/Playwright: `cash-flow.mjs` lulus pada 320 px dan 1440 px; `auth.mjs` lulus pada 320 px dan 1440 px. Tangkapan layar `320-masuk.png`, `320-otp.png`, `320-pemulihan.png`, `320-keluar.png`, `1440-masuk.png`, `1440-otp.png`, `1440-pemulihan.png`, dan `1440-keluar.png` telah ditinjau secara visual tanpa overflow atau pemotongan konten.
  - `git diff --check`: lulus.
  - `python3 scripts/quality.py quick`: lulus (`foundation` 18.34s, `syntax` 0.27s, `fixtures` 1.13s).
- **Status:** Siap di-commit dan di-push ke `origin/feat/6-core-04-auth-ui`; pembaruan deskripsi PR `#80` dan balasan komentar review dilakukan setelah push.
