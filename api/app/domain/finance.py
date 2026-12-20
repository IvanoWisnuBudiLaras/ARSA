"""Aturan hitung arus kas deterministik sesuai docs/PLD.md.

Modul ini sengaja tidak mengimpor framework HTTP, ORM, atau SDK penyedia AI.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP

FORMULA_VERSION = "pld-v1"


class DomainValidationError(ValueError):
    """Dilempar saat nilai masukan melanggar batas aturan produk."""


def round_rupiah(value: Decimal | int) -> int:
    """Bulatkan nominal ke rupiah bulat dengan nilai tepat setengah menjauh dari nol."""
    if isinstance(value, bool):
        raise DomainValidationError("Nilai rupiah harus berupa angka, bukan boolean.")
    decimal_value = Decimal(value)
    if not decimal_value.is_finite():
        raise DomainValidationError("Nilai rupiah harus berupa angka terbatas.")
    return int(decimal_value.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


@dataclass(frozen=True)
class CashFlowResult:
    revenue: int
    expense: int
    closing_cash: int
    reserve_delta: int
    formula_version: str = FORMULA_VERSION


def calculate_cash_flow(
    *,
    opening_cash: int,
    reserve_limit: int,
    volume: int,
    sell_price: int,
    ingredient_cost_per_unit: int,
    fixed_cost: int,
    other_variable_cost: int = 0,
    action_cost: int = 0,
) -> CashFlowResult:
    """Hitung penerimaan, pengeluaran, kas akhir, dan selisih batas aman dalam IDR bulat."""
    if any(
        isinstance(item, bool)
        for item in (
            opening_cash,
            reserve_limit,
            volume,
            sell_price,
            ingredient_cost_per_unit,
            fixed_cost,
            other_variable_cost,
            action_cost,
        )
    ):
        raise DomainValidationError("Masukan perhitungan harus berupa bilangan bulat.")

    if volume < 0 or sell_price < 0 or ingredient_cost_per_unit < 0:
        raise DomainValidationError(
            "Volume, harga jual, dan biaya bahan tidak boleh negatif."
        )
    if fixed_cost < 0 or other_variable_cost < 0 or action_cost < 0:
        raise DomainValidationError("Biaya usaha dan biaya tindakan tidak boleh negatif.")
    if reserve_limit < 0:
        raise DomainValidationError("Batas aman kas tidak boleh negatif.")

    revenue = round_rupiah(Decimal(volume) * Decimal(sell_price))
    expense = round_rupiah(
        Decimal(volume) * Decimal(ingredient_cost_per_unit)
        + Decimal(other_variable_cost)
        + Decimal(fixed_cost)
        + Decimal(action_cost)
    )
    closing_cash = round_rupiah(
        Decimal(opening_cash) + Decimal(revenue) - Decimal(expense)
    )
    reserve_delta = round_rupiah(Decimal(closing_cash) - Decimal(reserve_limit))
    return CashFlowResult(
        revenue=revenue,
        expense=expense,
        closing_cash=closing_cash,
        reserve_delta=reserve_delta,
    )
