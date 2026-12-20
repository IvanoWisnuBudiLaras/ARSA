#!/usr/bin/env bash
set -euo pipefail

# Uji kesiapan API dan kompatibilitas skenario lintas web/api saat kedua modul ada.
cd api
if command -v uv >/dev/null 2>&1; then
  uv sync --frozen --group dev
  uv run pytest -v tests/test_startup.py tests/test_domain.py
else
  if [ ! -d .venv ]; then
    python3 -m venv .venv
  fi
  .venv/bin/python -m pip install -q -e . pytest httpx
  .venv/bin/pytest -v tests/test_startup.py tests/test_domain.py
fi
