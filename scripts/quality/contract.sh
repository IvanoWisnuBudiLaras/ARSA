#!/usr/bin/env bash
set -euo pipefail

(
  cd web
  if [ ! -d node_modules ]; then
    npm ci --no-audit --no-fund
  fi
  npx vitest run src/tests/decision.test.ts
)

if ! command -v uv >/dev/null 2>&1; then
  echo "Prasyarat hilang: uv wajib terpasang untuk menjalankan uji kontrak API." >&2
  exit 2
fi

(
  cd api
  uv sync --frozen --group dev
  uv run pytest -v tests/test_contracts.py tests/test_registry.py tests/test_idempotency.py
)
