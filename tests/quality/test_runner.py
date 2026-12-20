"""Buktikan kegagalan menggunakan salinan terpilih dalam repositori sementara."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class RunnerTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for name in ("README.md", "LICENSE", "AGENTS.md", "docs/decisions/README.md",
                     ".github/pull_request_template.md"):
            dest = self.root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, dest)
        for name in ("scripts", "tests/quality", "tests/fixtures", ".github/workflows"):
            shutil.copytree(ROOT / name, self.root / name)
        for path in (ROOT / "docs").iterdir():
            if path.name == "decisions":
                continue
            dest = self.root / "docs" / path.name
            if path.is_dir():
                shutil.copytree(path, dest)
            else:
                shutil.copyfile(path, dest)
        self.git("init", "-q", "-b", "main")
        self.commit()

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def commit(self):
        self.git("add", ".")
        self.git("-c", "user.name=QA", "-c", "user.email=qa@example.invalid",
                 "-c", "commit.gpgsign=false", "commit", "-qm", "fixture")

    def verify(self, mode, code, expected):
        result = subprocess.run([sys.executable, "scripts/quality.py", mode],
                                cwd=self.root, text=True, capture_output=True)
        self.assertEqual(result.returncode, code, result.stdout)
        self.assertIn(expected, result.stdout, result.stdout)
        return result.stdout + result.stderr

    def test_missing_document(self):
        (self.root / "docs/BRD.md").unlink()
        self.verify("foundation", 1, "dokumen")

    def test_invalid_workflow(self):
        (self.root / ".github/workflows/broken.yaml").write_text("jobs: [")
        self.verify("foundation", 1, "actionlint")

    def test_secret(self):
        self.verify("foundation", 0, "PASS foundation")
        synthetic = "ghp_" + "Qk2a7L9bHX13mW8Rtz45dcU6sFp0nEvBjAYi"
        (self.root / "sample.txt").write_text("github_token = " + synthetic)
        self.commit()
        self.assertNotIn(synthetic, self.verify("foundation", 1, "gitleaks"))

    def test_runner_syntax(self):
        (self.root / "scripts/broken.py").write_text("def invalid(")
        self.verify("syntax", 1, "FAIL syntax")

    def test_fixture_contract_and_assertion(self):
        path = self.root / "tests/fixtures/shared/warung.json"
        data = json.loads(path.read_text())
        self.verify("fixtures", 0, "PASS fixtures")
        data["skenario"][0]["porsi"] = "100"
        path.write_text(json.dumps(data))
        self.verify("fixtures", 1, "FAIL fixtures")
        data["skenario"][0]["porsi"] = 100
        data["skenario"][0]["kas_akhir"] += 1
        path.write_text(json.dumps(data))
        self.verify("fixtures", 1, "FAIL fixtures")

    def test_invalid_business_fixtures(self):
        shared = self.root / "tests/fixtures/shared"
        cash = shared / "arus.csv"
        original = cash.read_text()
        self.assertIn("1650000", original)
        cash.write_text(original.replace("1650000", "1650001", 1))
        self.verify("fixtures", 1, "FAIL fixtures")
        cash.write_text(original)
        for name, row_id, key, value in [
            ("akun.json", "uji-03", "akses", {"dapur": ["timur"]}),
            ("kapasitas.json", "M1", "bisa", 61),
            ("harga.json", "H1", "per_kg", 1),
        ]:
            with self.subTest(name=name):
                path = shared / name
                original = path.read_text()
                rows = json.loads(original)
                next(row for row in rows if row["id"] == row_id)[key] = value
                try:
                    path.write_text(json.dumps(rows))
                    self.verify("fixtures", 1, "FAIL fixtures")
                finally:
                    path.write_text(original)
        self.verify("fixtures", 0, "PASS fixtures")

    def test_failing_assertion(self):
        hook = self.root / "scripts/quality/unit.sh"
        hook.parent.mkdir(exist_ok=True)
        hook.write_text("python3 -c 'import unittest; unittest.TestCase().assertEqual(1, 2)'")
        self.verify("unit", 1, "FAIL unit")

    def test_activation_and_exit_code(self):
        shutil.rmtree(self.root / "scripts/quality", ignore_errors=True)
        self.verify("frontend", 2, "NOT TESTED frontend")
        (self.root / "package.json").write_text("{}")
        self.verify("frontend", 1, "FAIL frontend")
        hook = self.root / "scripts/quality/frontend.sh"
        hook.parent.mkdir(exist_ok=True)
        hook.write_text("echo private-output; exit 17")
        output = self.verify("frontend", 1, "kode 17")
        self.assertNotIn("private-output", output)


if __name__ == "__main__":
    unittest.main()
