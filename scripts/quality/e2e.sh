#!/usr/bin/env bash
set -euo pipefail

# Catatan: E2E browser penuh (Playwright) dikerjakan pada #65 [F-05].
# Skrip ini selalu membangun ulang ekspor statis agar tidak memakai output usang,
# lalu memverifikasi struktur halaman inti dan kontrol form utama.
cd web
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npm run build

test -f out/index.html
test -f out/risiko.html
test -f out/rencana.html
grep -q 'lang="id"' out/index.html
grep -q "Usaha" out/index.html
grep -q "Risiko" out/index.html
grep -q "Rencana" out/index.html
grep -q 'id="saldo-awal"' out/index.html
grep -q 'id="batas-aman"' out/index.html
grep -q 'id="biaya-tetap"' out/index.html
