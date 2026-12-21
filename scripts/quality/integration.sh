#!/usr/bin/env bash
set -euo pipefail

# Pemeriksaan kompatibilitas lintas modul (web & api) tanpa menduplikasi gate backend.
# Catatan: integrasi nyata web-API dan PostgreSQL berstatus NOT TESTED sampai #7/#8.
if ! command -v uv >/dev/null 2>&1; then
  echo "Prasyarat hilang: uv wajib terpasang untuk instalasi dependensi terkunci (api/uv.lock)." >&2
  exit 2
fi

uv sync --project api --frozen --group dev
uv run --project api --frozen --group dev python - <<'PY'
import json
from pathlib import Path
import re

finance_text = Path("api/app/domain/finance.py").read_text(encoding="utf-8")
match = re.search(r"MAX_SAFE_IDR\s*=\s*([0-9_]+)", finance_text)
assert match, "MAX_SAFE_IDR tidak ditemukan di api/app/domain/finance.py"
max_safe_idr = int(match.group(1).replace("_", ""))
assert max_safe_idr == (2**53 - 1), f"Batas MAX_SAFE_IDR ({max_safe_idr}) tidak selaras dengan JS MAX_SAFE_INTEGER"

fixture = json.loads(Path("tests/fixtures/shared/warung.json").read_text(encoding="utf-8"))
assert fixture["mata_uang"] == "IDR"
assert len(fixture["skenario"]) >= 5

import yaml

spec = yaml.safe_load(Path("docs/api/openapi.yaml").read_text(encoding="utf-8"))
ready_schema = (
    spec["paths"]["/health/ready"]["get"]["responses"]["200"]["content"]["application/json"]["schema"]
)
assert "ready" in ready_schema.get("properties", {}), "Properti ready hilang dari skema /health/ready"
assert "ready" in ready_schema.get("required", []), "ready wajib ada di required /health/ready"
assert ready_schema["properties"]["ready"].get("type") == "boolean", "ready harus bertipe boolean"

error_schema = spec["components"]["schemas"]["Error"]
error_props = error_schema.get("properties", {})
error_required = set(error_schema.get("required", []))
for key in ("code", "message", "request_id"):
    assert key in error_props, f"Properti {key} hilang dari components.schemas.Error"
    assert key in error_required, f"{key} wajib ada di required components.schemas.Error"
PY
