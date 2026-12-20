#!/usr/bin/env bash
set -euo pipefail

cd api
if command -v uv >/dev/null 2>&1; then
  uv sync --frozen --group dev
  uv run pytest -v
else
  if [ ! -d .venv ]; then
    python3 -m venv .venv
  fi
  .venv/bin/python -m pip install -q -e . pytest httpx
  .venv/bin/pytest -v
fi
