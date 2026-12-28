"""Fixture terisolasi untuk pengujian AI Provider Abstraction (Issue #44).

Data warung nasi sintetis hanya untuk pengujian otomatis dan tidak boleh diimpor
dari kode aplikasi produksi (``api/app/``).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any
from uuid import UUID

from app.ai.contracts import DEFAULT_ALLOWED_TOOLS, MinimumContext, ProviderError

SYNTHETIC_REQUEST_ID = UUID("11111111-1111-4111-8111-111111111111")
SYNTHETIC_BUSINESS_ID = UUID("22222222-2222-4222-8222-222222222222")
SYNTHETIC_EVIDENCE_ID = UUID("33333333-3333-4333-8333-333333333333")
SYNTHETIC_RISK_ID = UUID("44444444-4444-4444-8444-444444444444")
SYNTHETIC_PRODUCT_ID = UUID("55555555-5555-4555-8555-555555555555")
SYNTHETIC_OPTION_ID = UUID("66666666-6666-4666-8666-666666666666")


@dataclass(frozen=True)
class WarungNasiFixture:
    opening_cash: int = 1_000_000
    fixed_cost: int = 100_000
    reserve_limit: int = 1_230_000
    volume: int = 100
    base_sell_price: int = 10_000
    base_ingredient_cost: int = 6_000
    shock_ingredient_cost: int = 7_000
    raised_sell_price: int = 10_500
    expected_shock_closing_cash: int = 1_200_000
    expected_raised_closing_cash: int = 1_250_000


WARUNG_NASI = WarungNasiFixture()


def build_warung_context(
    question: str = "Berapa perkiraan kas akhir warung jika harga bahan naik ke Rp7.000?",
) -> MinimumContext:
    return MinimumContext(
        request_id=SYNTHETIC_REQUEST_ID,
        business_id=SYNTHETIC_BUSINESS_ID,
        profile_version=1,
        question=question,
        allowed_tools=list(DEFAULT_ALLOWED_TOOLS),
        evidence_ids=[SYNTHETIC_EVIDENCE_ID],
    )


class StaticFixtureProvider:
    """Adapter tiruan khusus tes yang mengembalikan keluaran atau galat yang ditentukan."""

    def __init__(
        self,
        name: str,
        *,
        response: dict[str, Any] | None = None,
        error: Exception | None = None,
    ) -> None:
        self._name = name
        self._response = response
        self._error = error

    @property
    def name(self) -> str:
        return self._name

    def generate(self, context: MinimumContext) -> dict[str, Any]:
        if self._error is not None:
            raise self._error
        assert self._response is not None
        return self._response


def valid_answer_payload(provider_name: str = "gemini") -> dict[str, Any]:
    return {
        "kind": "answer",
        "text": "Berdasarkan simulasi program, kas akhir turun ke Rp1.200.000 saat bahan naik ke Rp7.000.",
        "tool_calls": [],
        "evidence_ids": [str(SYNTHETIC_EVIDENCE_ID)],
        "provider_name": provider_name,
        "model_name": "gemini-test",
        "latency_ms": 120,
    }


def valid_tool_call_payload(provider_name: str = "gemini") -> dict[str, Any]:
    return {
        "kind": "tool_call",
        "tool_calls": [
            {
                "tool_name": "simulate",
                "arguments": {
                    "risk_id": str(SYNTHETIC_RISK_ID),
                    "version": 1,
                    "options": [
                        {
                            "option_id": str(SYNTHETIC_OPTION_ID),
                            "product_id": str(SYNTHETIC_PRODUCT_ID),
                            "unit_price": 10500,
                            "units_sold": 100,
                            "purchase_mode": "follow_sales",
                            "action_cost": 0,
                        }
                    ],
                },
            }
        ],
        "evidence_ids": [str(SYNTHETIC_EVIDENCE_ID)],
        "provider_name": provider_name,
        "model_name": "gemini-test",
        "latency_ms": 95,
    }


def rate_limited_error() -> ProviderError:
    return ProviderError(
        "rate_limited",
        "Batas kuota layanan asisten tercapai. Silakan coba lagi nanti atau gunakan simulasi manual.",
        manual_fallback_available=True,
        retryable=True,
        status_code=429,
    )
