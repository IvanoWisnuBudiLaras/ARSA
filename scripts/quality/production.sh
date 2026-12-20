#!/usr/bin/env bash
set -euo pipefail

cd web
test -d out
! grep -rniE "Warung Nasi Sari|Kedai Kopi Pagi|lorem ipsum|debug-panel|mock-api|tombol uji" out/
