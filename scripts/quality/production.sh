#!/usr/bin/env bash
set -euo pipefail

cd web
if [ ! -d out ]; then
  if [ ! -d node_modules ]; then
    npm ci --no-audit --no-fund
  fi
  npm run build
fi
test -d out
! grep -rniE "Warung Nasi Sari|Kedai Kopi Pagi|lorem ipsum|debug-panel|mock-api|tombol uji" out/
