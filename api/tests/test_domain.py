"""Uji kemurnian modul domain dan perhitungan acuan warung dari fixture bersama."""

import ast
from decimal import Decimal, localcontext
import json
from pathlib import Path

import pytest

from app.domain.finance import (
    DomainValidationError,
    FORMULA_VERSION,
    MAX_SAFE_IDR,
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


def _package_module(app_root: Path, file_path: Path) -> str:
    rel = file_path.resolve().relative_to(app_root.resolve())
    parts = list(rel.parts)
    if parts[-1] == "__init__.py":
        parts = parts[:-1]
    else:
        parts[-1] = rel.stem
        parts = parts[:-1]
    return ".".join(["app", *parts])


def _resolve_internal_module(app_root: Path, module_name: str) -> Path | None:
    if not module_name.startswith("app.") and module_name != "app":
        return None
    rel_parts = module_name.split(".")[1:]
    if not rel_parts:
        candidate = app_root / "__init__.py"
        return candidate if candidate.exists() else None
    file_path = app_root.joinpath(*rel_parts).with_suffix(".py")
    if file_path.exists():
        return file_path
    pkg_init = app_root.joinpath(*rel_parts, "__init__.py")
    return pkg_init if pkg_init.exists() else None


def test_domain_has_no_http_orm_or_sdk_imports():
    app_root = Path(__file__).resolve().parents[1] / "app"
    domain_dir = app_root / "domain"
    queue = list(domain_dir.rglob("*.py"))
    visited: set[Path] = set()

    while queue:
        path = queue.pop(0).resolve()
        if path in visited:
            continue
        visited.add(path)
        pkg_parts = _package_module(app_root, path).split(".")
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    root = alias.name.split(".")[0]
                    assert root not in FORBIDDEN_DOMAIN_IMPORTS, (
                        f"Impor terlarang '{alias.name}' di {path.name}"
                    )
                    target = _resolve_internal_module(app_root, alias.name)
                    if target is not None:
                        queue.append(target)
            elif isinstance(node, ast.ImportFrom):
                if node.level > 0:
                    anchor = pkg_parts[: max(0, len(pkg_parts) - (node.level - 1))]
                    base = ".".join(anchor + ([node.module] if node.module else []))
                else:
                    base = node.module or ""
                if base:
                    root = base.split(".")[0]
                    assert root not in FORBIDDEN_DOMAIN_IMPORTS, (
                        f"Impor terlarang '{base}' di {path.name}"
                    )
                candidates = [base] if base else []
                for alias in node.names:
                    if alias.name != "*":
                        candidates.append(f"{base}.{alias.name}" if base else alias.name)
                for candidate in candidates:
                    target = _resolve_internal_module(app_root, candidate)
                    if target is not None:
                        queue.append(target)


def test_round_rupiah_half_away_from_zero():
    assert round_rupiah(Decimal("0.5")) == 1
    assert round_rupiah(Decimal("-0.5")) == -1
    assert round_rupiah(Decimal("1.4")) == 1
    assert round_rupiah(Decimal("-1.4")) == -1
    assert round_rupiah(Decimal("0")) == 0
    assert round_rupiah(MAX_SAFE_IDR) == MAX_SAFE_IDR
    with localcontext() as ctx:
        ctx.prec = 3
        assert round_rupiah(Decimal(MAX_SAFE_IDR)) == MAX_SAFE_IDR
    with pytest.raises(DomainValidationError):
        round_rupiah(Decimal("1e60"))
    with pytest.raises(DomainValidationError):
        round_rupiah(Decimal("1e1000000"))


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


def test_zero_and_boundary_safe_range():
    zero = calculate_cash_flow(
        opening_cash=0,
        reserve_limit=0,
        volume=0,
        sell_price=0,
        ingredient_cost_per_unit=0,
        fixed_cost=0,
    )
    assert zero.revenue == 0
    assert zero.expense == 0
    assert zero.closing_cash == 0
    assert zero.reserve_delta == 0

    edge = calculate_cash_flow(
        opening_cash=MAX_SAFE_IDR,
        reserve_limit=MAX_SAFE_IDR,
        volume=0,
        sell_price=0,
        ingredient_cost_per_unit=0,
        fixed_cost=0,
    )
    assert edge.closing_cash == MAX_SAFE_IDR
    assert edge.reserve_delta == 0


@pytest.mark.parametrize(
    "kwargs",
    [
        {"volume": 1.5, "sell_price": 101},
        {"volume": "100"},
        {"sell_price": True},
        {"opening_cash": True},
        {"volume": -1},
        {"ingredient_cost_per_unit": -1},
        {"volume": MAX_SAFE_IDR + 1},
        {"volume": 10**15, "sell_price": 10**15},
    ],
)
def test_invalid_types_negatives_and_overflow_are_rejected(kwargs: dict):
    base = {
        "opening_cash": 0,
        "reserve_limit": 0,
        "volume": 0,
        "sell_price": 0,
        "ingredient_cost_per_unit": 0,
        "fixed_cost": 0,
    }
    base.update(kwargs)
    with pytest.raises(DomainValidationError):
        calculate_cash_flow(**base)
