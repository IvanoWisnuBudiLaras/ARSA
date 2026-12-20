"""Periksa data acuan, tanpa mengimpor atau menyimulasikan aplikasi."""

import csv
import json
from datetime import date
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

    def test_arus_kas(self):
        saldo, tanggal = {}, {}
        with (FIXTURES / "shared/arus.csv").open(newline="") as file:
            for row in csv.DictReader(file):
                key = row["kasus"], row["usaha"], row["lokasi"]
                hari = date.fromisoformat(row["tanggal"])
                masuk, keluar, akhir = (int(row[k]) for k in ("masuk", "keluar", "saldo"))
                self.assertGreaterEqual(min(masuk, keluar), 0)
                if row["kejadian"] == "saldo_awal":
                    self.assertNotIn(key, saldo)
                    self.assertEqual(masuk + keluar, 0)
                else:
                    self.assertGreaterEqual(hari, tanggal[key])
                    self.assertEqual(akhir, saldo[key] + masuk - keluar, row)
                saldo[key], tanggal[key] = akhir, hari
                if row["kejadian"] == "jatuh_tempo":
                    self.assertEqual(akhir, -100_000)
                if row["kejadian"] == "ongkir":
                    self.assertEqual(akhir, 1_050_000)
                if row["kejadian"] == "pelunasan_5_dus":
                    self.assertEqual(hari, date(2026, 12, 14))
        self.assertEqual(saldo, {
            ("G1", "grosir", "gudang"): 1_650_000, ("G2", "grosir", "gudang"): 300_000,
            ("J1", "jasa", "studio"): 950_000, ("C1", "dapur", "barat"): 430_000,
            ("C1", "dapur", "timur"): 350_000,
        })

    def test_kapasitas(self):
        cases = json.loads((FIXTURES / "shared/kapasitas.json").read_text())
        self.assertCountEqual([c["id"] for c in cases], ["M1", "M2", "M3", "J2"])
        for case in cases:
            limits = []
            for item in case["wajib"]:
                available = item["ada"] - item["dipesan"] - item["rusak"]
                self.assertGreaterEqual(min(item["dipesan"], item["rusak"], available), 0)
                self.assertGreater(item["per_unit"], 0)
                limits.append(available // item["per_unit"])
            self.assertEqual(min(limits), case["bisa"])
            self.assertEqual(max(0, case["pesanan"] - min(limits)), case["kurang"])

    def test_harga(self):
        rows = json.loads((FIXTURES / "shared/harga.json").read_text())
        self.assertCountEqual([r["id"] for r in rows], ["H1", "H2", "H3", "H4", "H5", "H6"])
        day = date(2026, 12, 7)
        for row in rows:
            kg = row["kg"]
            if kg is None or kg <= 0:
                self.assertIsNone(row["per_kg"])
                self.assertEqual(row["hasil"], "tanya_berat" if kg is None else "tolak")
                continue
            self.assertEqual(row["per_kg"] * kg, row["rupiah"])
            if (row["wilayah"], row["mutu"], row["jenis"]) != ("Surabaya", "premium", "penawaran"):
                self.assertEqual(row["hasil"], "beda_pasar")
            else:
                self.assertLessEqual(date.fromisoformat(row["tanggal"]), day)
                current = day <= date.fromisoformat(row["sampai"])
                self.assertEqual(row["hasil"], "cocok" if current else "kedaluwarsa")

    def test_identitas_dan_kendali(self):
        users = json.loads((FIXTURES / "shared/akun.json").read_text())
        by_id = {u["id"]: u for u in users}
        self.assertEqual(len(by_id), 3)
        self.assertCountEqual([u["peran"] for u in users], ["pemilik", "pengelola", "super_admin"])
        self.assertFalse(by_id["uji-03"]["akses"])
        for user in users:
            self.assertEqual(set(user), {"id", "email", "peran", "akses"})
            self.assertTrue(user["email"].endswith("@example.invalid"))
        cases = json.loads((FIXTURES / "agent/kendali.json").read_text())
        self.assertCountEqual([c["id"] for c in cases], [f"K{i}" for i in range(1, 13)])
        for case in cases:
            user = by_id[case["akun"]]
            if case["aksi"] == "lihat_kesehatan_layanan":
                self.assertEqual(user["peran"], "super_admin")
                continue
            permitted = case["lokasi"] in user["akses"].get(case["usaha"], [])
            if case["aksi"] == "setujui":
                permitted = permitted and user["peran"] == "pemilik"
            self.assertEqual(case["hasil"] != "tolak", permitted, case["id"])
            if case["aksi"] == "batal":
                self.assertEqual(case["hasil"], {
                    "sebelum_model": "batal", "saat_model": "buang_hasil",
                    "setelah_commit": "cek_status",
                }[case["tahap"]])


if __name__ == "__main__":
    unittest.main()
