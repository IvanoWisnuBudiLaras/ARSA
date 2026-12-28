"""Kontrak ketat untuk Agent Runtime dan Tool Registry ARSA.

Identitas pengguna, peran, dan ID usaha selalu berasal dari server melalui
``RuntimeContext`` dan tidak pernah diterima sebagai atribut bebas dari model.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Literal
from uuid import UUID

from pydantic import Field

from app.http.contracts import (
    NonEmptyStr,
    PositiveSafeInt,
    SafeInt,
    StrictContractModel,
)

AgentRole = Literal["owner", "manager", "super_admin"]
ToolEffect = Literal["read_only", "draft_only"]
TraceStatus = Literal["ok", "rejected", "error", "stopped"]
RunStatus = Literal["completed", "stopped", "failed"]

CANONICAL_TOOL_NAMES: tuple[str, ...] = (
    "read_profile",
    "assess_risk",
    "simulate",
    "draft_plan",
)

FORBIDDEN_TOOL_NAMES: frozenset[str] = frozenset(
    {
        "approve",
        "approve_plan",
        "human_approval",
        "confirm_approval",
        "delete_history",
        "grant_permission",
        "revoke_permission",
        "exec_sql",
        "run_command",
    }
)


class ReadProfileInput(StrictContractModel):
    """Masukan alat ``read_profile`` (baca saja)."""

    profile_id: UUID
    version: PositiveSafeInt


class AssessRiskInput(StrictContractModel):
    """Masukan alat ``assess_risk`` dari bukti terotorisasi."""

    profile_id: UUID
    profile_version: PositiveSafeInt
    evidence_ids: list[UUID] = Field(min_length=1, max_length=20)


class SimulateOptionInput(StrictContractModel):
    """Satu opsi skenario pada alat ``simulate``."""

    option_id: NonEmptyStr
    volume: SafeInt
    sell_price: SafeInt
    ingredient_cost_per_unit: SafeInt
    action_cost: SafeInt = 0


class SimulateInput(StrictContractModel):
    """Masukan alat ``simulate`` (kalkulasi deterministik, tidak menimpa profil)."""

    risk_id: UUID
    version: PositiveSafeInt
    options: list[SimulateOptionInput] = Field(min_length=1, max_length=10)


class DraftPlanInput(StrictContractModel):
    """Masukan alat ``draft_plan`` (hanya membuat draf pending, bukan persetujuan)."""

    simulation_id: UUID
    option_id: NonEmptyStr
    goal: NonEmptyStr
    constraints: list[NonEmptyStr] = Field(default_factory=list, max_length=20)
    actions: list[NonEmptyStr] = Field(min_length=1, max_length=20)
    review_date: NonEmptyStr


class RuntimeConfig(StrictContractModel):
    """Batas eksekusi loop agen yang dikonfigurasi server."""

    max_steps: int = Field(default=8, ge=1, le=20)
    max_tokens: int = Field(default=4096, ge=64, le=100_000)
    max_wall_seconds: float = Field(default=30.0, gt=0.0, le=120.0)


@dataclass(frozen=True)
class RuntimeContext:
    """Konteks eksekusi tepercaya yang dibentuk oleh server."""

    request_id: UUID
    actor_id: str
    role: AgentRole
    business_id: UUID
    profile_version: int
    question: str
    evidence_ids: tuple[UUID, ...] = ()
    allowed_tools: tuple[str, ...] = CANONICAL_TOOL_NAMES


ToolHandler = Callable[[RuntimeContext, StrictContractModel], dict[str, Any]]


@dataclass(frozen=True)
class RegisteredTool:
    """Definisi lengkap satu alat terdaftar dalam ``ToolRegistry``."""

    name: str
    schema_version: str
    description: str
    input_model: type[StrictContractModel]
    effect: ToolEffect
    allowed_roles: frozenset[AgentRole]
    timeout_seconds: int
    max_retries: int
    handler: ToolHandler


class AgentTraceEntry(StrictContractModel):
    """Satu baris jejak audit tanpa kredensial, prompt mentah, atau argumen sensitif."""

    allow_null_fields = frozenset({"reason"})
    step: int = Field(ge=1)
    tool_name: NonEmptyStr
    status: TraceStatus
    duration_ms: int = Field(ge=0)
    reason: str | None = None


class AgentRunResult(StrictContractModel):
    """Hasil akhir satu putaran runtime agen."""

    allow_null_fields = frozenset({"stop_reason", "final_text", "last_tool_output"})
    status: RunStatus
    stop_reason: str | None = None
    final_text: str | None = None
    steps_executed: int = Field(ge=0)
    tokens_used: int = Field(ge=0)
    trace: list[AgentTraceEntry] = Field(default_factory=list)
    last_tool_output: dict[str, Any] | None = None
