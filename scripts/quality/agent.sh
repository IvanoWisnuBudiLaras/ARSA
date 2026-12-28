#!/usr/bin/env bash
set -euo pipefail

cd api
uv run --frozen --group dev pytest -v tests/test_agent_runtime.py tests/test_ai_provider.py
