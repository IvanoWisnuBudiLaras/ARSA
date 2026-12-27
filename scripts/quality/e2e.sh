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
test -f out/simulasi.html
test -f out/404.html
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
node tests/navigation.mjs
node tests/auth.mjs
