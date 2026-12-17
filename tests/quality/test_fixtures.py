"""Periksa data acuan, tanpa mengimpor atau menyimulasikan aplikasi."""

import json
import unittest
from pathlib import Path

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


class FixtureTests(unittest.TestCase):
    def setUp(self):
        self.warung = json.loads((FIXTURES / "shared/warung.json").read_text())
        self.rows = self.warung["skenario"]
        self.cash = {row["id"]: row["kas_akhir"] for row in self.rows}

    def test_contract(self):
        self.assertEqual(self.warung["mata_uang"], "IDR")
        self.assertEqual(len(self.rows), len(self.cash))
        self.assertEqual(set(self.cash), {"acuan", "naik", "ubah", "sepi", "tutup"})
        for key in ("kas_awal", "biaya_tetap", "cadangan"):
            self.assertIs(type(self.warung[key]), int)
        for row in self.rows:
            self.assertEqual(set(row), {"id", "porsi", "jual", "bahan", "kas_akhir"})
            for key in ("porsi", "jual", "bahan"):
                self.assertIs(type(row[key]), int)
                self.assertGreaterEqual(row[key], 0)
            self.assertIs(type(row["kas_akhir"]), int)

    def test_pld(self):
        for row in self.rows:
            receipts = row["jual"] * row["porsi"]
            expenses = row["bahan"] * row["porsi"] + self.warung["biaya_tetap"]
            self.assertEqual(self.warung["kas_awal"] + receipts - expenses, row["kas_akhir"])
        self.assertEqual(self.cash["acuan"], 1_300_000)
        self.assertEqual(self.cash["naik"] - self.cash["acuan"], -100_000)
        self.assertEqual(self.cash["ubah"] - self.cash["naik"], 50_000)
        self.assertEqual(self.cash["sepi"] - self.warung["cadangan"], -15_000)
        self.assertEqual(self.cash["tutup"], 900_000)
        actual = self.warung["realisasi"]
        self.assertEqual(actual["kas"] - self.cash[actual["skenario"]], actual["selisih"])
        self.assertEqual(actual["selisih"], -30_000)

    def test_agent_cases(self):
        cases = json.loads((FIXTURES / "agent/kasus.json").read_text())
        ids = [case["id"] for case in cases]
        self.assertCountEqual(ids, "harga pasokan permintaan kas utang sumber tolak provider kurang koreksi".split())
        for case in cases:
            self.assertTrue(case["tujuan"].strip() and case["harapan"].strip())
            data = case["input"]
            self.assertIsInstance(data, dict)
            self.assertTrue(data)
            for option in data.get("opsi", []):
                self.assertIn(option, self.cash)
            for key in ("awal", "baru", "rencana"):
                if key in data:
                    self.assertIn(data[key], self.cash)


if __name__ == "__main__":
    unittest.main()
