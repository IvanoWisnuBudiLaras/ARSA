"""Pengujian unit dan regresi untuk Agent Runtime dan Tool Registry (#45)."""

from __future__ import annotations

import pytest

from app.agent import (
    AgentRuntime,
    CANONICAL_TOOL_NAMES,
    ReadProfileInput,
    RegisteredTool,
    RuntimeConfig,
    ToolRegistry,
    ToolRegistryError,
    ToolValidationError,
    build_default_tool_registry,
)
from tests.fixtures.agent_runtime_fixtures import (
    BASELINE_OPTION_ID,
    OTHER_PROFILE_ID,
    PRODUCT_ID,
    RAISED_OPTION_ID,
    RISK_ID,
    SIMULATION_ID,
    WARUNG_PROFILE_ID,
    ScriptedProvider,
    make_context,
    make_warung_handlers,
)


def test_default_registry_registers_only_canonical_tools_without_approval() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    assert registry.names() == CANONICAL_TOOL_NAMES
    assert "approve_plan" not in registry.names()
    assert "human_approval" not in registry.names()

    specs = {s.name: s for s in registry.specs()}
    assert specs["read_profile"].effect == "read_only"
    assert specs["assess_risk"].effect == "read_only"
    assert specs["simulate"].effect == "read_only"
    assert specs["draft_plan"].effect == "draft_only"


def test_registry_rejects_human_approval_and_super_admin() -> None:
    registry = ToolRegistry()
    handler = make_warung_handlers()["read_profile"]

    with pytest.raises(ToolRegistryError, match="dilarang"):
        registry.register(
            RegisteredTool(
                name="approve_plan",
                schema_version="1.0",
                description="Tidak boleh ada.",
                input_model=ReadProfileInput,
                effect="draft_only",
                allowed_roles=frozenset({"owner"}),
                timeout_seconds=10,
                max_retries=0,
                handler=handler,
            )
        )

    with pytest.raises(ToolRegistryError, match="super_admin"):
        registry.register(
            RegisteredTool(
                name="read_profile",
                schema_version="1.0",
                description="Super admin tidak boleh akses usaha.",
                input_model=ReadProfileInput,
                effect="read_only",
                allowed_roles=frozenset({"super_admin"}),
                timeout_seconds=10,
                max_retries=0,
                handler=handler,
            )
        )


def test_valid_simulate_warung_nasi_matches_pld_numbers() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {
                        "tool_name": "simulate",
                        "arguments": {
                            "risk_id": str(RISK_ID),
                            "version": 1,
                            "options": [
                                {
                                    "option_id": str(BASELINE_OPTION_ID),
                                    "product_id": str(PRODUCT_ID),
                                    "unit_price": 10_000,
                                    "units_sold": 100,
                                    "purchase_mode": "follow_sales",
                                    "action_cost": 0,
                                },
                                {
                                    "option_id": str(RAISED_OPTION_ID),
                                    "product_id": str(PRODUCT_ID),
                                    "unit_price": 10_500,
                                    "units_sold": 100,
                                    "purchase_mode": "follow_sales",
                                    "action_cost": 0,
                                },
                            ],
                        },
                    }
                ],
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 12,
            },
            {
                "kind": "answer",
                "text": "Kas akhir tanpa tindakan Rp1.200.000; dengan harga Rp10.500 menjadi Rp1.250.000.",
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 10,
            },
        ]
    )

    runtime = AgentRuntime(provider=provider, registry=registry)
    result = runtime.run(make_context())

    assert result.status == "completed"
    assert result.steps_executed == 2
    assert len(result.trace) == 1
    assert result.trace[0].tool_name == "simulate"
    assert result.trace[0].status == "ok"
    assert result.trace[0].duration_ms >= 0

    assert result.last_tool_output is not None
    by_id = {row["option_id"]: row for row in result.last_tool_output["results"]}
    assert by_id[str(BASELINE_OPTION_ID)]["closing_cash"] == 1_200_000
    assert by_id[str(BASELINE_OPTION_ID)]["reserve_delta"] == -30_000
    assert by_id[str(RAISED_OPTION_ID)]["closing_cash"] == 1_250_000
    assert by_id[str(RAISED_OPTION_ID)]["reserve_delta"] == 20_000


def test_unknown_tool_is_rejected() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {"tool_name": "approve_plan", "arguments": {"plan_id": "x"}}
                ],
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            }
        ]
    )

    result = AgentRuntime(provider=provider, registry=registry).run(make_context())
    assert result.status == "stopped"
    assert result.stop_reason == "invalid_tool_proposal"
    assert result.trace[0].status == "rejected"


def test_extra_attribute_in_tool_arguments_is_rejected() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {
                        "tool_name": "read_profile",
                        "arguments": {
                            "profile_id": str(WARUNG_PROFILE_ID),
                            "version": 1,
                            "role": "owner",
                        },
                    }
                ],
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            }
        ]
    )

    result = AgentRuntime(provider=provider, registry=registry).run(make_context())
    assert result.status == "stopped"
    assert result.stop_reason == "invalid_tool_proposal"
    assert result.trace[0].tool_name == "provider"
    assert result.trace[0].status == "rejected"

    with pytest.raises(ToolValidationError):
        registry.validate_and_authorize(
            "read_profile",
            {"profile_id": str(WARUNG_PROFILE_ID), "version": 1, "role": "owner"},
            role="owner",
        )


def test_cross_business_access_is_denied() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {
                        "tool_name": "read_profile",
                        "arguments": {
                            "profile_id": str(OTHER_PROFILE_ID),
                            "version": 1,
                        },
                    }
                ],
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            }
        ]
    )

    result = AgentRuntime(provider=provider, registry=registry).run(make_context())
    assert result.status == "stopped"
    assert result.stop_reason == "cross_business_denied"
    assert result.trace[0].status == "rejected"


def test_manager_cannot_draft_plan() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {
                        "tool_name": "draft_plan",
                        "arguments": {
                            "simulation_id": str(SIMULATION_ID),
                            "option_id": str(RAISED_OPTION_ID),
                            "goal": "Jaga kas di atas cadangan",
                            "constraints": {
                                "reserve": 1230000,
                                "budget": 0,
                                "required_option_ids": [str(RAISED_OPTION_ID)],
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
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            }
        ]
    )

    result = AgentRuntime(provider=provider, registry=registry).run(
        make_context(role="manager")
    )
    assert result.status == "stopped"
    assert result.stop_reason == "unauthorized_role"
    assert result.trace[0].status == "rejected"


def test_repeated_tool_call_without_progress_stops_loop() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    call = {
        "kind": "tool_call",
        "tool_calls": [
            {
                "tool_name": "read_profile",
                "arguments": {
                    "profile_id": str(WARUNG_PROFILE_ID),
                    "version": 1,
                },
            }
        ],
        "provider_name": "scripted-test-provider",
        "model_name": "scripted-v1",
        "latency_ms": 5,
    }
    provider = ScriptedProvider(responses=[call, call])

    result = AgentRuntime(provider=provider, registry=registry).run(make_context())
    assert result.status == "stopped"
    assert result.stop_reason == "repeated_no_progress"
    assert result.steps_executed == 2
    assert result.trace[-1].status == "stopped"


def test_max_steps_limit_stops_loop() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(
        responses=[
            {
                "kind": "tool_call",
                "tool_calls": [
                    {
                        "tool_name": "read_profile",
                        "arguments": {"profile_id": str(WARUNG_PROFILE_ID), "version": 1},
                    }
                ],
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            },
            {
                "kind": "answer",
                "text": "Tidak tercapai karena max_steps=1.",
                "provider_name": "scripted-test-provider",
                "model_name": "scripted-v1",
                "latency_ms": 5,
            },
        ]
    )

    result = AgentRuntime(provider=provider, registry=registry).run(
        make_context(),
        config=RuntimeConfig(max_steps=1),
    )
    assert result.status == "stopped"
    assert result.stop_reason == "max_steps_exceeded"
    assert result.steps_executed == 1


def test_token_limit_stops_loop() -> None:
    registry = build_default_tool_registry(make_warung_handlers())
    provider = ScriptedProvider(responses=[])

    result = AgentRuntime(provider=provider, registry=registry).run(
        make_context(question="x" * 400),
        config=RuntimeConfig(max_tokens=64),
    )
    assert result.status == "stopped"
    assert result.stop_reason == "token_limit_exceeded"
    assert result.steps_executed == 0
