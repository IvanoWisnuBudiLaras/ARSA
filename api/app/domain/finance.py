"""Aturan hitung arus kas deterministik sesuai docs/PLD.md.

Modul ini sengaja tidak mengimpor framework HTTP, ORM, atau SDK penyedia AI.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP, localcontext

FORMULA_VERSION = "pld-v1"
MAX_SAFE_IDR = 9_007_199_254_740_991
MIN_SAFE_IDR = -9_007_199_254_740_991


class DomainValidationError(ValueError):
    """Dilempar saat nilai masukan atau hasil melanggar batas aturan produk."""


def _require_strict_int(name: str, value: object) -> int:
    if type(value) is not int:
        raise DomainValidationError(
            f"Parameter {name} harus berupa bilangan bulat (int), bukan {type(value).__name__}."
        )
    return value


def _require_safe_range(name: str, value: int, *, allow_negative: bool) -> int:
    if not allow_negative and value < 0:
        raise DomainValidationError(f"Parameter {name} tidak boleh negatif.")
    if value < MIN_SAFE_IDR or value > MAX_SAFE_IDR:
        raise DomainValidationError(
            f"Parameter {name} berada di luar batas rentang aman IDR."
        )
    return value


def round_rupiah(value: Decimal | int) -> int:
    """Bulatkan nominal ke rupiah bulat dengan nilai tepat setengah menjauh dari nol."""
    if isinstance(value, bool) or not isinstance(value, (int, Decimal)):
        raise DomainValidationError(
            "Nilai rupiah harus berupa int atau Decimal, bukan boolean, pecahan float, atau teks."
        )
    if isinstance(value, int):
        return _require_safe_range("rupiah", value, allow_negative=True)
    if not value.is_finite():
        raise DomainValidationError("Nilai rupiah harus berupa angka terbatas.")
    if value.copy_abs() > Decimal(MAX_SAFE_IDR + 1):
        raise DomainValidationError(
            "Nilai rupiah berada di luar batas rentang aman IDR."
        )
    with localcontext() as ctx:
        ctx.prec = 50
        rounded = int(value.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    return _require_safe_range("rupiah", rounded, allow_negative=True)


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
    opening_cash_i = _require_safe_range(
        "opening_cash",
        _require_strict_int("opening_cash", opening_cash),
        allow_negative=True,
    )
    reserve_limit_i = _require_safe_range(
        "reserve_limit",
        _require_strict_int("reserve_limit", reserve_limit),
        allow_negative=False,
    )
    volume_i = _require_safe_range(
        "volume",
        _require_strict_int("volume", volume),
        allow_negative=False,
    )
    sell_price_i = _require_safe_range(
        "sell_price",
        _require_strict_int("sell_price", sell_price),
        allow_negative=False,
    )
    ingredient_cost_i = _require_safe_range(
        "ingredient_cost_per_unit",
        _require_strict_int("ingredient_cost_per_unit", ingredient_cost_per_unit),
        allow_negative=False,
    )
    fixed_cost_i = _require_safe_range(
        "fixed_cost",
        _require_strict_int("fixed_cost", fixed_cost),
        allow_negative=False,
    )
    other_variable_i = _require_safe_range(
        "other_variable_cost",
        _require_strict_int("other_variable_cost", other_variable_cost),
        allow_negative=False,
    )
    action_cost_i = _require_safe_range(
        "action_cost",
        _require_strict_int("action_cost", action_cost),
        allow_negative=False,
    )

    with localcontext() as ctx:
        ctx.prec = 50
        revenue_dec = Decimal(volume_i) * Decimal(sell_price_i)
        expense_dec = (
            Decimal(volume_i) * Decimal(ingredient_cost_i)
            + Decimal(other_variable_i)
            + Decimal(fixed_cost_i)
            + Decimal(action_cost_i)
        )
        closing_cash_dec = Decimal(opening_cash_i) + revenue_dec - expense_dec
        reserve_delta_dec = closing_cash_dec - Decimal(reserve_limit_i)

    revenue = _require_safe_range("revenue", round_rupiah(revenue_dec), allow_negative=False)
    expense = _require_safe_range("expense", round_rupiah(expense_dec), allow_negative=False)
    closing_cash = _require_safe_range(
        "closing_cash", round_rupiah(closing_cash_dec), allow_negative=True
    )
    reserve_delta = _require_safe_range(
        "reserve_delta", round_rupiah(reserve_delta_dec), allow_negative=True
    )
    return CashFlowResult(
        revenue=revenue,
        expense=expense,
        closing_cash=closing_cash,
        reserve_delta=reserve_delta,
    )
