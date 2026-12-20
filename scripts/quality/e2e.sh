#!/usr/bin/env bash
set -euo pipefail

cd web
test -f out/index.html
test -f out/risiko.html
test -f out/rencana.html
grep -q "Usaha" out/index.html
grep -q "Risiko" out/index.html
grep -q "Rencana" out/index.html
grep -q 'lang="id"' out/index.html
