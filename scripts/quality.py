"""Jalankan gate lokal dan CI dari root ARSA dengan Python standar."""

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
HOOKS = Path("scripts/quality")
BASE = ("foundation", "syntax", "fixtures")
PRODUCT = ("frontend", "backend", "contract", "unit", "integration", "e2e",
           "agent", "production", "release", "https-check")
MODES = {"quick": BASE, "full": BASE + ("self-test",) + PRODUCT}
MODES.update({key: (key,) for key in BASE + PRODUCT + ("self-test",)})


def git(*args):
    return subprocess.check_output(["git", *args], text=True, stderr=subprocess.DEVNULL)


def components():
    paths = git("ls-files", "-co", "--exclude-standard", "-z", "--", ".",
                ":(exclude)docs/decisions/**").split("\0")
    files = [Path(p) for p in paths if p and Path(p).is_file()
             and p.split("/")[0] not in {"scripts", "tests", "docs", ".github"}]
    web = any(p.name == "package.json" or p.suffix in {".svelte", ".ts", ".tsx", ".js"}
              for p in files)
    api = any(p.name in {"pyproject.toml", "requirements.txt"} or p.suffix == ".py"
              for p in files)
    agent = any({"agent", "agents"} & set(p.parts) for p in files)
    app = web or api
    return {
        "frontend": web, "backend": api, "contract": app, "unit": app,
        "integration": (web and api) or Path("tests/integration").is_dir(),
        "e2e": web or Path("tests/e2e").is_dir(),
        "agent": agent or Path("tests/agent").is_dir(),
        "production": app, "release": app, "https-check": web,
    }


def execute(name, command):
    # Keluaran proses anak dapat memuat payload, kredensial atau potongan diff.
    try:
        output = subprocess.PIPE if name == "foundation" else subprocess.DEVNULL
        result = subprocess.run(command, stdout=output, stderr=subprocess.DEVNULL)
    except FileNotFoundError:
        return "BLOCKED", "alat tidak tersedia"
    if result.returncode:
        if result.stdout:
            for stage in ("git", "dokumen", "actionlint", "gitleaks"):
                if result.stdout.endswith(f"gate:{stage}\n".encode()):
                    return "FAIL", stage
        return "FAIL", f"{name} keluar dengan kode {result.returncode}"
    return "PASS", ""


def check(name, active, base):
    if name == "foundation":
        if not shutil.which("go"):
            return "BLOCKED", "Go tidak tersedia"
        return execute(name, ["bash", "scripts/check-foundation.sh", base])
    if name == "syntax":
        for folder in ("scripts", "tests/quality"):
            for path in Path(folder).rglob("*.py"):
                try:
                    compile(path.read_bytes(), str(path), "exec")
                except SyntaxError as error:
                    return "FAIL", f"{path} baris {error.lineno}"
        for path in Path("scripts").rglob("*.sh"):
            status, detail = execute(str(path), ["bash", "-n", str(path)])
            if status != "PASS":
                return status, detail
        return "PASS", ""
    if name in {"fixtures", "self-test"}:
        test = "test_fixtures.py" if name == "fixtures" else "test_runner.py"
        suite = "FixtureTests" if name == "fixtures" else "RunnerTests"
        return execute(test, [sys.executable, "tests/quality/" + test, "-v", suite])

    hook = HOOKS / (name + ".sh")
    if not hook.is_file():
        if active[name]:
            return "FAIL", f"komponen terdeteksi, {hook} wajib tersedia"
        return "NOT TESTED", "komponen belum tersedia"
    if not any(line.strip() and not line.lstrip().startswith("#")
               for line in hook.read_text().splitlines()):
        return "FAIL", f"{hook} kosong"
    return execute(str(hook), ["bash", "-euo", "pipefail", str(hook)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=MODES)
    parser.add_argument("--base", default="", help="SHA dasar pemeriksaan Git")
    args = parser.parse_args()
    os.chdir(ROOT)
    started = time.monotonic()
    sha = git("rev-parse", "HEAD").strip()
    dirty = bool(git("status", "--porcelain"))
    print(f"HEAD {sha} | working tree: {'berubah' if dirty else 'bersih'}", flush=True)
    active = components()
    results = []
    for name in MODES[args.mode]:
        before = time.monotonic()
        print(f"Menjalankan {name}", flush=True)
        status, detail = check(name, active, args.base)
        results.append(status)
        print(f"{status} {name} ({time.monotonic() - before:.2f}s) {detail}", flush=True)
    if args.mode == "full":
        print("NOT APPLICABLE release (verifikasi rilis terpisah)")
    print(f"Durasi {time.monotonic() - started:.2f}s")
    if "FAIL" in results:
        return 1
    if "BLOCKED" in results or "PASS" not in results:
        return 2
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, subprocess.CalledProcessError):
        print("BLOCKED: periksa Git, berkas dan alat lokal.", file=sys.stderr)
        sys.exit(2)
