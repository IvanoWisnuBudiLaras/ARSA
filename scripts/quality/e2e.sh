#!/usr/bin/env bash
set -euo pipefail

# Alur kas di browser. Integrasi layanan dan perjalanan lengkap tetap diuji pada #65.
# Skrip ini selalu membangun ulang ekspor statis agar tidak memakai output usang,
# lalu memverifikasi struktur halaman inti dan kontrol form utama.
cd web
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
export NEXT_PUBLIC_API_BASE_URL=/v1
npm run build

test -f out/index.html
test -f out/risiko.html
test -f out/rencana.html
for page in draf persetujuan progres; do
  if [[ -f "src/app/rencana/$page/page.tsx" ]]; then
    test -f "out/rencana/$page.html"
  fi
done
test -f out/masuk.html
test -f out/daftar.html
test -f out/keluar.html
grep -q 'lang="id"' out/index.html
grep -q "Usaha" out/index.html
grep -q "Risiko" out/index.html
grep -q "Rencana" out/index.html
grep -q 'id="saldo-awal"' out/index.html
grep -q 'id="batas-aman"' out/index.html
grep -q 'id="biaya-tetap"' out/index.html

export CHROME_BIN="${CHROME_BIN:-$(command -v google-chrome || command -v chromium || true)}"
if [[ ! -x "$CHROME_BIN" ]]; then
  echo 'Chrome atau Chromium diperlukan untuk uji alur kas.' >&2
  exit 1
fi
node tests/cash-flow.mjs
# Jalankan semua tes pemulihan yang sudah masuk bersama kontrak halamannya.
for suite in recovery-chat action-plan approval execution-progress; do
  if [[ -f "src/lib/contracts/$suite.ts" || -f "tests/$suite.mjs" ]]; then
    node "tests/$suite.mjs"
  fi
done
node tests/auth.mjs
