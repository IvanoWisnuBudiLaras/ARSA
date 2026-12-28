"""Fixture sintetis terisolasi untuk pengujian Agent Runtime dan Tool Registry (#45).

Data mengikuti skenario warung nasi satu minggu (transaksi tunai):
- Saldo awal Rp1.000.000, biaya tetap Rp100.000, cadangan Rp1.230.000
- 100 porsi, harga jual Rp10.000, bahan Rp6.000 -> Rp7.000 => kas akhir Rp1.200.000
- Harga jual Rp10.500 pada volume tetap 100 porsi => kas akhir Rp1.250.000
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any
from uuid import UUID

from app.agent.contracts import (
    AssessRiskInput,
    DraftPlanInput,
    ReadProfileInput,
    RuntimeContext,
    SimulateInput,
)
from app.ai.contracts import MinimumContext
from app.domain.finance import calculate_cash_flow
from app.http.contracts import StrictContractModel

REQUEST_ID = UUID("00000000-0000-4000-8000-000000000045")
WARUNG_BUSINESS_ID = UUID("11111111-1111-4111-8111-111111111111")
OTHER_BUSINESS_ID = UUID("22222222-2222-4222-8222-222222222222")
WARUNG_PROFILE_ID = UUID("33333333-3333-4333-8333-333333333333")
OTHER_PROFILE_ID = UUID("44444444-4444-4444-8444-444444444444")
EVIDENCE_ID = UUID("55555555-5555-4555-8555-555555555555")
RISK_ID = UUID("66666666-6666-4666-8666-666666666666")
SIMULATION_ID = UUID("77777777-7777-4777-8777-777777777777")
PRODUCT_ID = UUID("88888888-8888-4888-8888-888888888888")
BASELINE_OPTION_ID = UUID("99999999-9999-4999-8999-999999999999")
RAISED_OPTION_ID = UUID("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")
FIXED_OPTION_ID = UUID("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb")

WARUNG_OPENING_CASH = 1_000_000
WARUNG_FIXED_COST = 100_000
WARUNG_RESERVE_LIMIT = 1_230_000
WARUNG_SHOCK_INGREDIENT_COST = 7_000

PROFILE_OWNERS: dict[UUID, UUID] = {
    WARUNG_PROFILE_ID: WARUNG_BUSINESS_ID,
    OTHER_PROFILE_ID: OTHER_BUSINESS_ID,
}


def make_context(
    *,
    role: str = "owner",
    business_id: UUID = WARUNG_BUSINESS_ID,
    question: str = "Bandingkan dampak bahan naik ke Rp7.000 dan harga jual Rp10.500.",
    allowed_tools: tuple[str, ...] = (
        "read_profile",
        "assess_risk",
        "simulate",
        "draft_plan",
    ),
) -> RuntimeContext:
    return RuntimeContext(
        request_id=REQUEST_ID,
        actor_id="uji-01" if role == "owner" else ("uji-02" if role == "manager" else "uji-03"),
        role=role,  # type: ignore[arg-type]
        business_id=business_id,
        profile_version=1,
        question=question,
        evidence_ids=(EVIDENCE_ID,),
        allowed_tools=allowed_tools,
    )


def make_warung_handlers() -> dict[str, Any]:
    def read_profile(ctx: RuntimeContext, args: StrictContractModel) -> dict[str, Any]:
        assert isinstance(args, ReadProfileInput)
        owner_biz = PROFILE_OWNERS.get(args.profile_id)
        if owner_biz != ctx.business_id:
            raise PermissionError("Akses profil usaha lain ditolak.")
        return {
            "profile_id": str(args.profile_id),
            "version": args.version,
            "opening_cash": WARUNG_OPENING_CASH,
            "fixed_cost": WARUNG_FIXED_COST,
            "reserve_limit": WARUNG_RESERVE_LIMIT,
        }

    def assess_risk(ctx: RuntimeContext, args: StrictContractModel) -> dict[str, Any]:
        assert isinstance(args, AssessRiskInput)
        owner_biz = PROFILE_OWNERS.get(args.profile_id)
        if owner_biz != ctx.business_id:
            raise PermissionError("Akses bukti usaha lain ditolak.")
        return {
            "risk_id": str(RISK_ID),
            "exposure": "bahan_naik",
            "evidence_count": len(args.evidence_ids),
        }

    def simulate(ctx: RuntimeContext, args: StrictContractModel) -> dict[str, Any]:
        assert isinstance(args, SimulateInput)
        results = []
        for opt in args.options:
            purchased_units = opt.units_sold
            if opt.purchase_mode == "fixed_quantity":
                purchased_units = sum(p.quantity for p in (opt.purchases or []))
            extra_cost = max(purchased_units - opt.units_sold, 0) * WARUNG_SHOCK_INGREDIENT_COST
            cf = calculate_cash_flow(
                opening_cash=WARUNG_OPENING_CASH,
                reserve_limit=WARUNG_RESERVE_LIMIT,
                volume=opt.units_sold,
                sell_price=opt.unit_price,
                ingredient_cost_per_unit=WARUNG_SHOCK_INGREDIENT_COST,
                fixed_cost=WARUNG_FIXED_COST,
                other_variable_cost=extra_cost,
                action_cost=opt.action_cost,
            )
            results.append(
                {
                    "option_id": str(opt.option_id),
                    "closing_cash": cf.closing_cash,
                    "reserve_delta": cf.reserve_delta,
                    "formula_version": cf.formula_version,
                }
            )
        return {
            "simulation_id": str(SIMULATION_ID),
            "results": results,
        }

    def draft_plan(ctx: RuntimeContext, args: StrictContractModel) -> dict[str, Any]:
        assert isinstance(args, DraftPlanInput)
        return {
            "plan_status": "pending",
            "simulation_id": str(args.simulation_id),
            "option_id": str(args.option_id),
            "goal": args.goal,
        }

    return {
        "read_profile": read_profile,
        "assess_risk": assess_risk,
        "simulate": simulate,
        "draft_plan": draft_plan,
    }


@dataclass
class ScriptedProvider:
    """Provider tiruan terisolasi untuk menguji alur runtime agen secara deterministik."""

    responses: list[dict[str, Any]]
    name: str = "scripted-test-provider"
    _index: int = 0

    def generate(self, context: MinimumContext) -> dict[str, Any]:
        if self._index >= len(self.responses):
            return {
                "kind": "answer",
                "text": "Selesai tanpa langkah tambahan.",
                "provider_name": self.name,
                "model_name": "scripted-v1",
                "latency_ms": 5,
            }
        raw = self.responses[self._index]
        self._index += 1
        return raw
