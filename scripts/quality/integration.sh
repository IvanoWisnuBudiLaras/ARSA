#!/usr/bin/env bash
set -euo pipefail

# Pemeriksaan kompatibilitas lintas modul (web & api) tanpa menduplikasi gate backend.
# Catatan: integrasi nyata web-API dan PostgreSQL berstatus NOT TESTED sampai #7/#8.
python3 - <<'PY'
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
PY
