"""Registri alat terdaftar untuk Agent Runtime ARSA.

Persetujuan manusia, penghapusan riwayat, perubahan hak akses, dan eksekusi
perintah bebas dilarang didaftarkan sebagai alat agen.
"""

from __future__ import annotations

import re
from collections.abc import Mapping
from typing import Any

from pydantic import ValidationError

from app.agent.contracts import (
    AgentRole,
    AssessRiskInput,
    DraftPlanInput,
    FORBIDDEN_TOOL_NAMES,
    ReadProfileInput,
    RegisteredTool,
    SimulateInput,
    ToolHandler,
)
from app.ai.contracts import ToolSpec
from app.http.contracts import StrictContractModel

_TOOL_NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_]{0,63}$")


class ToolRegistryError(ValueError):
    """Dilempar saat definisi atau pendaftaran alat tidak sah."""


class ToolAuthorizationError(PermissionError):
    """Dilempar saat peran pemanggil tidak diizinkan mengakses alat."""


class ToolValidationError(ValueError):
    """Dilempar saat argumen alat tidak sesuai skema ketat."""


class ToolRegistry:
    """Registri tertutup alat agen dengan validasi nama, peran, efek, dan skema."""

    def __init__(self) -> None:
        self._tools: dict[str, RegisteredTool] = {}

    def register(self, tool: RegisteredTool) -> None:
        name = tool.name.strip()
        if not _TOOL_NAME_PATTERN.fullmatch(name):
            raise ToolRegistryError(
                f"Nama alat '{tool.name}' tidak valid. Gunakan huruf kecil, angka, atau '_'."
            )
        if name in FORBIDDEN_TOOL_NAMES:
            raise ToolRegistryError(
                f"Alat '{name}' dilarang didaftarkan karena menyentuh persetujuan manusia atau hak istimewa."
            )
        if name in self._tools:
            raise ToolRegistryError(f"Alat '{name}' sudah terdaftar. Nama ganda ditolak.")
        if tool.effect not in ("read_only", "draft_only"):
            raise ToolRegistryError(
                f"Efek alat '{tool.effect}' tidak diizinkan. Hanya 'read_only' atau 'draft_only'."
            )
        if not tool.allowed_roles:
            raise ToolRegistryError(f"Alat '{name}' wajib memiliki minimal satu peran diizinkan.")
        if "super_admin" in tool.allowed_roles:
            raise ToolRegistryError(
                f"Alat '{name}' tidak boleh diberikan kepada peran super_admin."
            )
        if not (1 <= tool.timeout_seconds <= 60):
            raise ToolRegistryError(
                f"Batas waktu alat '{name}' harus antara 1 dan 60 detik."
            )
        if not (0 <= tool.max_retries <= 3):
            raise ToolRegistryError(
                f"Batas ulang alat '{name}' harus antara 0 dan 3."
            )
        self._tools[name] = tool

    def get(self, name: str) -> RegisteredTool:
        tool = self._tools.get(name)
        if tool is None:
            raise ToolRegistryError(f"Alat '{name}' tidak terdaftar.")
        return tool

    def names(self) -> tuple[str, ...]:
        return tuple(self._tools.keys())

    def specs(self) -> tuple[ToolSpec, ...]:
        return tuple(
            ToolSpec(
                name=t.name,
                schema_version=t.schema_version,
                description=t.description,
                effect=t.effect,
                timeout_seconds=t.timeout_seconds,
                max_retries=t.max_retries,
            )
            for t in self._tools.values()
        )

    def validate_and_authorize(
        self,
        tool_name: str,
        raw_arguments: dict[str, Any],
        *,
        role: AgentRole,
    ) -> tuple[RegisteredTool, StrictContractModel]:
        tool = self.get(tool_name)
        if role not in tool.allowed_roles:
            raise ToolAuthorizationError(
                f"Peran '{role}' tidak diizinkan memanggil alat '{tool_name}'."
            )
        if not isinstance(raw_arguments, dict):
            raise ToolValidationError(
                f"Argumen alat '{tool_name}' harus berupa objek JSON."
            )
        try:
            validated = tool.input_model.model_validate(raw_arguments)
        except ValidationError:
            raise ToolValidationError(
                f"Argumen alat '{tool_name}' tidak sesuai skema ketat atau memuat atribut tambahan."
            ) from None
        return tool, validated


def build_default_tool_registry(handlers: Mapping[str, ToolHandler]) -> ToolRegistry:
    """Bangun registri kanonik berisi read_profile, assess_risk, simulate, dan draft_plan."""
    required = ("read_profile", "assess_risk", "simulate", "draft_plan")
    missing = [name for name in required if name not in handlers]
    if missing:
        raise ToolRegistryError(
            f"Handler wajib belum tersedia untuk alat: {', '.join(missing)}."
        )

    registry = ToolRegistry()
    registry.register(
        RegisteredTool(
            name="read_profile",
            schema_version="1.0",
            description="Membaca ringkasan profil usaha sesuai versi.",
            input_model=ReadProfileInput,
            effect="read_only",
            allowed_roles=frozenset({"owner", "manager"}),
            timeout_seconds=10,
            max_retries=1,
            handler=handlers["read_profile"],
        )
    )
    registry.register(
        RegisteredTool(
            name="assess_risk",
            schema_version="1.0",
            description="Menilai paparan risiko dari bukti terotorisasi.",
            input_model=AssessRiskInput,
            effect="read_only",
            allowed_roles=frozenset({"owner", "manager"}),
            timeout_seconds=15,
            max_retries=1,
            handler=handlers["assess_risk"],
        )
    )
    registry.register(
        RegisteredTool(
            name="simulate",
            schema_version="1.0",
            description="Menjalankan simulasi arus kas deterministik tanpa mengubah profil.",
            input_model=SimulateInput,
            effect="read_only",
            allowed_roles=frozenset({"owner", "manager"}),
            timeout_seconds=15,
            max_retries=0,
            handler=handlers["simulate"],
        )
    )
    registry.register(
        RegisteredTool(
            name="draft_plan",
            schema_version="1.0",
            description="Menyusun draf rencana berstatus pending untuk ditinjau pemilik.",
            input_model=DraftPlanInput,
            effect="draft_only",
            allowed_roles=frozenset({"owner"}),
            timeout_seconds=15,
            max_retries=0,
            handler=handlers["draft_plan"],
        )
    )
    return registry
