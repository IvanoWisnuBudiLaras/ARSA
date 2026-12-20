#!/usr/bin/env bash
set -euo pipefail

cd web
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npx vitest run src/tests/decision.test.ts
