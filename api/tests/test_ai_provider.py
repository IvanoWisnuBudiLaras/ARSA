"""Uji otomatis AI Provider Abstraction (Issue #44 [D-05])."""

from __future__ import annotations

import copy
from pathlib import Path

import pytest

from app.ai import (
    AIProviderRegistry,
    ProviderError,
    ProviderRegistrationError,
    ensure_no_mock_in_production,
    invoke_provider,
    validate_provider_response,
)
from app.domain.finance import calculate_cash_flow
from tests.fixtures.ai_provider_fixtures import (
    SYNTHETIC_OPTION_ID,
    WARUNG_NASI,
    StaticFixtureProvider,
    build_warung_context,
    rate_limited_error,
    valid_answer_payload,
    valid_tool_call_payload,
)


def test_warung_nasi_deterministic_calculation_matches_fixture():
    """Angka keuangan dihitung deterministik oleh app.domain.finance, bukan model AI."""
    shock = calculate_cash_flow(
        opening_cash=WARUNG_NASI.opening_cash,
        reserve_limit=WARUNG_NASI.reserve_limit,
        volume=WARUNG_NASI.volume,
        sell_price=WARUNG_NASI.base_sell_price,
        ingredient_cost_per_unit=WARUNG_NASI.shock_ingredient_cost,
        fixed_cost=WARUNG_NASI.fixed_cost,
    )
    assert shock.closing_cash == WARUNG_NASI.expected_shock_closing_cash
    assert shock.reserve_delta == -30_000

    raised = calculate_cash_flow(
        opening_cash=WARUNG_NASI.opening_cash,
        reserve_limit=WARUNG_NASI.reserve_limit,
        volume=WARUNG_NASI.volume,
        sell_price=WARUNG_NASI.raised_sell_price,
        ingredient_cost_per_unit=WARUNG_NASI.shock_ingredient_cost,
        fixed_cost=WARUNG_NASI.fixed_cost,
    )
    assert raised.closing_cash == WARUNG_NASI.expected_raised_closing_cash
    assert raised.reserve_delta == 20_000


def test_valid_answer_and_tool_call_accepted():
    ctx = build_warung_context()

    answer = invoke_provider(
        StaticFixtureProvider("gemini", response=valid_answer_payload()),
        ctx,
    )
    assert answer.kind == "answer"
    assert "Rp1.200.000" in (answer.text or "")

    tool_resp = invoke_provider(
        StaticFixtureProvider("gemini", response=valid_tool_call_payload()),
        ctx,
    )
    assert tool_resp.kind == "tool_call"
    assert tool_resp.tool_calls[0].tool_name == "simulate"


def test_malformed_and_foreign_fields_rejected():
    payload = valid_answer_payload()
    payload["unexpected_field"] = "tidak_dikenal"

    with pytest.raises(ProviderError) as exc_info:
        validate_provider_response(payload)

    assert exc_info.value.kind == "malformed_output"
    assert exc_info.value.manual_fallback_available is True
    assert exc_info.value.status_code == 502


def test_unknown_tool_proposal_rejected_before_execution():
    payload = valid_tool_call_payload()
    payload["tool_calls"][0]["tool_name"] = "approve_external_transfer"

    with pytest.raises(ProviderError) as exc_info:
        validate_provider_response(payload)

    assert exc_info.value.kind == "invalid_tool_proposal"
    assert exc_info.value.manual_fallback_available is True
    assert exc_info.value.status_code == 422


def test_tool_proposal_arguments_must_match_closed_schema():
    payload = valid_tool_call_payload()
    payload["tool_calls"][0]["arguments"]["unknown"] = "x"

    with pytest.raises(ProviderError) as extra_exc:
        validate_provider_response(payload)

    assert extra_exc.value.kind == "invalid_tool_proposal"
    assert extra_exc.value.status_code == 422

    wrong_type = valid_tool_call_payload()
    wrong_type["tool_calls"][0]["arguments"]["options"][0]["units_sold"] = "banyak"
    with pytest.raises(ProviderError) as type_exc:
        validate_provider_response(wrong_type)

    assert type_exc.value.kind == "invalid_tool_proposal"
    assert type_exc.value.status_code == 422

    unregistered = valid_tool_call_payload()
    unregistered["tool_calls"][0]["tool_name"] = "custom_tool"
    with pytest.raises(ProviderError) as unreg_exc:
        validate_provider_response(unregistered, allowed_tools=("simulate", "custom_tool"))

    assert unreg_exc.value.kind == "invalid_tool_proposal"
    assert unreg_exc.value.status_code == 422


def test_tool_outside_caller_allowlist_is_rejected():
    payload = valid_tool_call_payload()

    with pytest.raises(ProviderError) as exc_info:
        validate_provider_response(payload, allowed_tools=("read_profile",))

    assert exc_info.value.kind == "invalid_tool_proposal"
    assert exc_info.value.status_code == 422


def test_simulate_purchase_mode_rules_follow_contract():
    fixed = valid_tool_call_payload()
    option = fixed["tool_calls"][0]["arguments"]["options"][0]
    option["purchase_mode"] = "fixed_quantity"
    option["purchases"] = [
        {"ingredient_id": "77777777-7777-4777-8777-777777777777", "quantity": 100}
    ]
    assert validate_provider_response(fixed).kind == "tool_call"

    missing_purchases = valid_tool_call_payload()
    missing_purchases["tool_calls"][0]["arguments"]["options"][0]["purchase_mode"] = (
        "fixed_quantity"
    )
    with pytest.raises(ProviderError) as missing_exc:
        validate_provider_response(missing_purchases)
    assert missing_exc.value.kind == "invalid_tool_proposal"
    assert missing_exc.value.status_code == 422

    forbidden_purchases = valid_tool_call_payload()
    forbidden_purchases["tool_calls"][0]["arguments"]["options"][0]["purchases"] = [
        {"ingredient_id": "77777777-7777-4777-8777-777777777777", "quantity": 100}
    ]
    with pytest.raises(ProviderError) as forbidden_exc:
        validate_provider_response(forbidden_purchases)
    assert forbidden_exc.value.kind == "invalid_tool_proposal"
    assert forbidden_exc.value.status_code == 422


def test_draft_plan_uses_documented_constraints_actions_and_date():
    payload = {
        "kind": "tool_call",
        "tool_calls": [
            {
                "tool_name": "draft_plan",
                "arguments": {
                    "simulation_id": "88888888-8888-4888-8888-888888888888",
                    "option_id": str(SYNTHETIC_OPTION_ID),
                    "goal": "Jaga kas di atas cadangan",
                    "constraints": {
                        "reserve": 1230000,
                        "budget": 0,
                        "required_option_ids": [str(SYNTHETIC_OPTION_ID)],
                    },
                    "actions": [
                        {
                            "description": "Sesuaikan harga jual menjadi Rp10.500",
                            "cost": 0,
                            "due_on": "2026-12-13",
                        }
                    ],
                    "review_date": "2026-12-13",
                },
            }
        ],
        "evidence_ids": [],
        "provider_name": "gemini",
        "model_name": "gemini-test",
        "latency_ms": 50,
    }
    assert validate_provider_response(payload).tool_calls[0].tool_name == "draft_plan"

    bad_date = copy.deepcopy(payload)
    bad_date["tool_calls"][0]["arguments"]["review_date"] = "bukan tanggal"
    with pytest.raises(ProviderError) as date_exc:
        validate_provider_response(bad_date)
    assert date_exc.value.kind == "invalid_tool_proposal"
    assert date_exc.value.status_code == 422


def test_rejected_tool_name_not_echoed_in_safe_message():
    marker = "approve_plan_rahasiaku"
    payload = valid_tool_call_payload()
    payload["tool_calls"][0]["tool_name"] = marker

    with pytest.raises(ProviderError) as exc_info:
        validate_provider_response(payload)

    assert exc_info.value.kind == "invalid_tool_proposal"
    assert marker not in exc_info.value.safe_message


def test_timeout_and_429_return_safe_error_with_manual_fallback():
    ctx = build_warung_context()

    timeout_provider = StaticFixtureProvider("gemini", error=TimeoutError("timed out"))
    with pytest.raises(ProviderError) as timeout_exc:
        invoke_provider(timeout_provider, ctx)
    assert timeout_exc.value.kind == "timeout"
    assert timeout_exc.value.manual_fallback_available is True
    assert timeout_exc.value.status_code == 504
    assert timeout_exc.value.retryable is True

    quota_provider = StaticFixtureProvider("gemini", error=rate_limited_error())
    with pytest.raises(ProviderError) as quota_exc:
        invoke_provider(quota_provider, ctx)
    assert quota_exc.value.kind == "rate_limited"
    assert quota_exc.value.manual_fallback_available is True
    assert quota_exc.value.status_code == 429
    assert quota_exc.value.retryable is True


def test_registry_rejects_duplicate_and_mock_in_production():
    dev_registry = AIProviderRegistry(environment="development")
    p1 = StaticFixtureProvider("gemini", response=valid_answer_payload())
    dev_registry.register(p1)
    assert dev_registry.names() == ("gemini",)

    with pytest.raises(ProviderRegistrationError):
        dev_registry.register(StaticFixtureProvider("gemini", response=valid_answer_payload()))

    prod_registry = AIProviderRegistry(environment="production")
    with pytest.raises(ProviderRegistrationError):
        prod_registry.register(StaticFixtureProvider("mock_gemini", response=valid_answer_payload()))

    with pytest.raises(ProviderRegistrationError):
        ensure_no_mock_in_production("fixture_provider", environment="production")


def test_domain_and_ai_abstraction_do_not_import_test_fixtures_or_vendor_sdks():
    root = Path(__file__).resolve().parents[1] / "app"
    forbidden = ("tests.fixtures", "openai", "anthropic", "google.generativeai")
    for path in list((root / "domain").glob("*.py")) + list((root / "ai").glob("*.py")):
        source = path.read_text(encoding="utf-8")
        for token in forbidden:
            assert token not in source, f"{path} tidak boleh mengimpor {token}"
