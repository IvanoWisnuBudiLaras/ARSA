"""Uji kemurnian modul domain dan perhitungan acuan warung dari fixture bersama."""

import ast
from decimal import Decimal
import json
from pathlib import Path

import pytest

from app.domain.finance import (
    DomainValidationError,
    FORMULA_VERSION,
    calculate_cash_flow,
    round_rupiah,
)

FORBIDDEN_DOMAIN_IMPORTS = {
    "fastapi",
    "starlette",
    "httpx",
    "requests",
    "sqlalchemy",
    "psycopg",
    "psycopg2",
    "openai",
    "anthropic",
    "google",
}


def test_domain_has_no_http_orm_or_sdk_imports():
    domain_dir = Path(__file__).resolve().parents[1] / "app" / "domain"
    for path in domain_dir.glob("*.py"):
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    root = alias.name.split(".")[0]
                    assert root not in FORBIDDEN_DOMAIN_IMPORTS, (
                        f"Impor terlarang '{alias.name}' di {path.name}"
                    )
            elif isinstance(node, ast.ImportFrom) and node.module:
                root = node.module.split(".")[0]
                assert root not in FORBIDDEN_DOMAIN_IMPORTS, (
                    f"Impor terlarang '{node.module}' di {path.name}"
                )


def test_round_rupiah_half_away_from_zero():
    assert round_rupiah(Decimal("0.5")) == 1
    assert round_rupiah(Decimal("-0.5")) == -1
    assert round_rupiah(Decimal("1.4")) == 1
    assert round_rupiah(Decimal("-1.4")) == -1
    assert round_rupiah(Decimal("0")) == 0


def test_warung_fixture_scenarios_match_pld():
    fixture_path = (
        Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "shared" / "warung.json"
    )
    data = json.loads(fixture_path.read_text(encoding="utf-8"))

    for scenario in data["skenario"]:
        result = calculate_cash_flow(
            opening_cash=data["kas_awal"],
            reserve_limit=data["cadangan"],
            volume=scenario["porsi"],
            sell_price=scenario["jual"],
            ingredient_cost_per_unit=scenario["bahan"],
            fixed_cost=data["biaya_tetap"],
        )
        assert result.closing_cash == scenario["kas_akhir"], scenario["id"]
        assert result.formula_version == FORMULA_VERSION


def test_negative_inputs_and_booleans_are_rejected():
    with pytest.raises(DomainValidationError):
        calculate_cash_flow(
            opening_cash=1_000_000,
            reserve_limit=1_230_000,
            volume=-1,
            sell_price=10_000,
            ingredient_cost_per_unit=6_000,
            fixed_cost=100_000,
        )

    with pytest.raises(DomainValidationError):
        calculate_cash_flow(
            opening_cash=1_000_000,
            reserve_limit=1_230_000,
            volume=100,
            sell_price=10_000,
            ingredient_cost_per_unit=-1,
            fixed_cost=100_000,
        )

    with pytest.raises(DomainValidationError):
        calculate_cash_flow(
            opening_cash=True,
            reserve_limit=1_230_000,
            volume=100,
            sell_price=10_000,
            ingredient_cost_per_unit=6_000,
            fixed_cost=100_000,
        )
