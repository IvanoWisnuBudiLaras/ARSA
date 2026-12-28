#!/usr/bin/env bash
set -euo pipefail

cd web
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npm run build

test -d out
! grep -rniE "Warung Nasi Sari|Warung Nasi Sintetis|Kedai Kopi Pagi|Kedai Kopi Sintetis|lorem ipsum|debug-panel|mock-api|tombol uji" out/
