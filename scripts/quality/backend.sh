#!/usr/bin/env bash
set -euo pipefail

if ! command -v uv >/dev/null 2>&1; then
  echo "Prasyarat hilang: uv wajib terpasang untuk instalasi dependensi terkunci (api/uv.lock)." >&2
  exit 2
fi

cd api
uv sync --frozen --group dev
uv run pytest -v
