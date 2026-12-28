"""Kontrak ketat dan validasi keluaran abstraksi penyedia AI ARSA.

Modul ini memisahkan usulan model dari eksekusi alat dan kalkulasi deterministik
di ``app.domain.finance``. Semua bentuk asing ditolak sebelum alat dijalankan.
"""

from __future__ import annotations

from typing import Any, Literal
from uuid import UUID

from pydantic import Field, ValidationError, model_validator

from app.http.contracts import NonEmptyStr, PositiveSafeInt, SafeInt, StrictContractModel

ProviderErrorKind = Literal[
    "timeout",
    "rate_limited",
    "malformed_output",
    "provider_unavailable",
    "invalid_tool_proposal",
]

DEFAULT_ALLOWED_TOOLS: tuple[str, ...] = (
    "read_profile",
    "assess_risk",
    "simulate",
    "draft_plan",
)


class ProviderError(RuntimeError):
    """Galat aman dari penyedia AI tanpa membocorkan kredensial atau prompt mentah."""

    def __init__(
        self,
        kind: ProviderErrorKind,
        safe_message: str,
        *,
        manual_fallback_available: bool = True,
        retryable: bool = False,
        status_code: int = 503,
    ) -> None:
        super().__init__(safe_message)
        self.kind: ProviderErrorKind = kind
        self.safe_message = safe_message
        self.manual_fallback_available = manual_fallback_available
        self.retryable = retryable
        self.status_code = status_code


class ToolSpec(StrictContractModel):
    """Definisi alat terdaftar sesuai TSD bagian 'Jalankan agen dengan izin terbatas'."""

    name: NonEmptyStr
    schema_version: NonEmptyStr
    description: NonEmptyStr
    effect: Literal["read_only", "draft_only"]
    timeout_seconds: int = Field(ge=1, le=60)
    max_retries: int = Field(ge=0, le=3)


class ReadProfileArguments(StrictContractModel):
    """Argumen tertutup alat ``read_profile`` (baca saja)."""

    profile_id: UUID
    version: PositiveSafeInt


class AssessRiskArguments(StrictContractModel):
    """Argumen tertutup alat ``assess_risk`` dari bukti terotorisasi."""

    profile_id: UUID
    profile_version: PositiveSafeInt
    evidence_ids: list[UUID] = Field(min_length=1, max_length=20)


class SimulateOptionArguments(StrictContractModel):
    """Satu opsi skenario pada argumen alat ``simulate``."""

    option_id: NonEmptyStr
    volume: SafeInt
    sell_price: SafeInt
    ingredient_cost_per_unit: SafeInt
    action_cost: SafeInt = 0


class SimulateArguments(StrictContractModel):
    """Argumen tertutup alat ``simulate`` (tidak menimpa profil)."""

    risk_id: UUID
    version: PositiveSafeInt
    options: list[SimulateOptionArguments] = Field(min_length=1, max_length=10)


class DraftPlanArguments(StrictContractModel):
    """Argumen tertutup alat ``draft_plan`` (hanya draf pending)."""

    simulation_id: UUID
    option_id: NonEmptyStr
    goal: NonEmptyStr
    constraints: list[NonEmptyStr] = Field(default_factory=list, max_length=20)
    actions: list[NonEmptyStr] = Field(min_length=1, max_length=20)
    review_date: NonEmptyStr


TOOL_ARGUMENT_MODELS: dict[str, type[StrictContractModel]] = {
    "read_profile": ReadProfileArguments,
    "assess_risk": AssessRiskArguments,
    "simulate": SimulateArguments,
    "draft_plan": DraftPlanArguments,
}


class MinimumContext(StrictContractModel):
    """Konteks minimum yang disanitasi sebelum dikirim ke penyedia AI."""

    request_id: UUID
    business_id: UUID
    profile_version: PositiveSafeInt
    question: NonEmptyStr
    allowed_tools: list[NonEmptyStr] = Field(min_length=1)
    evidence_ids: list[UUID] = Field(default_factory=list)


class ToolCallProposal(StrictContractModel):
    """Usulan panggilan alat dari model AI (belum dieksekusi)."""

    tool_name: NonEmptyStr
    arguments: dict[str, Any] = Field(default_factory=dict)


class ProviderResponse(StrictContractModel):
    """Respons terstruktur standar dari seluruh penyedia AI."""

    kind: Literal["answer", "tool_call"]
    text: NonEmptyStr | None = None
    tool_calls: list[ToolCallProposal] = Field(default_factory=list)
    evidence_ids: list[UUID] = Field(default_factory=list)
    provider_name: NonEmptyStr
    model_name: NonEmptyStr
    latency_ms: int = Field(ge=0, le=120_000)

    @model_validator(mode="after")
    def _validate_kind_payload(self) -> "ProviderResponse":
        if self.kind == "answer":
            if not self.text:
                raise ValueError("Respons 'answer' wajib menyertakan teks jawaban.")
            if self.tool_calls:
                raise ValueError("Respons 'answer' tidak boleh menyertakan tool_calls.")
        elif self.kind == "tool_call":
            if not self.tool_calls:
                raise ValueError(
                    "Respons 'tool_call' wajib menyertakan minimal satu usulan alat."
                )
        return self


def validate_provider_response(
    raw: dict[str, Any],
    *,
    allowed_tools: tuple[str, ...] | list[str] = DEFAULT_ALLOWED_TOOLS,
) -> ProviderResponse:
    """Validasi respons mentah dan tolak bentuk asing atau alat tidak terdaftar."""
    if not isinstance(raw, dict):
        raise ProviderError(
            "malformed_output",
            "Format jawaban asisten tidak sesuai. Silakan gunakan simulasi manual.",
            manual_fallback_available=True,
            retryable=False,
            status_code=502,
        )

    try:
        response = ProviderResponse.model_validate(raw)
    except Exception:
        raise ProviderError(
            "malformed_output",
            "Format jawaban asisten tidak sesuai. Silakan gunakan simulasi manual.",
            manual_fallback_available=True,
            retryable=False,
            status_code=502,
        ) from None

    allowed = frozenset(allowed_tools)
    for proposal in response.tool_calls:
        if proposal.tool_name not in allowed:
            raise ProviderError(
                "invalid_tool_proposal",
                "Usulan tindakan tidak diizinkan dan ditolak.",
                manual_fallback_available=True,
                retryable=False,
                status_code=422,
            )
        model = TOOL_ARGUMENT_MODELS.get(proposal.tool_name)
        if model is None:
            raise ProviderError(
                "invalid_tool_proposal",
                "Usulan tindakan tidak diizinkan dan ditolak.",
                manual_fallback_available=True,
                retryable=False,
                status_code=422,
            )
        try:
            model.model_validate(proposal.arguments)
        except ValidationError:
            raise ProviderError(
                "invalid_tool_proposal",
                "Argumen usulan tindakan tidak sesuai skema dan ditolak.",
                manual_fallback_available=True,
                retryable=False,
                status_code=422,
            ) from None

    return response
