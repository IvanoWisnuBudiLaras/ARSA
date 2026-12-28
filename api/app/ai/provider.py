"""Antarmuka dan registri terpusat penyedia AI ARSA.

SDK vendor tetap terisolasi di dalam implementasi adapter masing-masing dan
tidak boleh diimpor dari modul domain.
"""

from __future__ import annotations

import re
from typing import Protocol, runtime_checkable

from app.ai.contracts import (
    MinimumContext,
    ProviderError,
    ProviderResponse,
    validate_provider_response,
)

_PROVIDER_NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_-]{0,63}$")
_MOCK_NAME_MARKERS = ("mock", "fake", "stub", "fixture", "dummy")


class ProviderRegistrationError(ValueError):
    """Dilempar saat nama atau pendaftaran penyedia AI tidak valid atau ganda."""


@runtime_checkable
class AIProvider(Protocol):
    """Kontrak minimum setiap adapter penyedia AI."""

    @property
    def name(self) -> str: ...

    def generate(self, context: MinimumContext) -> ProviderResponse | dict[str, object]: ...


def ensure_no_mock_in_production(provider_name: str, *, environment: str) -> None:
    """Tolak penyedia tiruan/fixture saat berjalan pada lingkungan produksi."""
    env = environment.strip().lower()
    normalized = provider_name.strip().lower()
    if env == "production" and any(marker in normalized for marker in _MOCK_NAME_MARKERS):
        raise ProviderRegistrationError(
            f"Penyedia tiruan '{provider_name}' dilarang digunakan pada lingkungan produksi."
        )


class AIProviderRegistry:
    """Registri penyedia AI dengan penolakan nama tidak valid atau ganda."""

    def __init__(self, *, environment: str = "development") -> None:
        self._environment = environment.strip().lower()
        self._providers: dict[str, AIProvider] = {}

    def register(self, provider: AIProvider) -> None:
        if not isinstance(provider, AIProvider):
            raise ProviderRegistrationError(
                "Penyedia harus mengimplementasikan kontrak AIProvider."
            )
        normalized = provider.name.strip().lower()
        if not _PROVIDER_NAME_PATTERN.fullmatch(normalized):
            raise ProviderRegistrationError(
                f"Nama penyedia '{provider.name}' tidak valid. Gunakan huruf kecil, angka, '-' atau '_'."
            )
        ensure_no_mock_in_production(normalized, environment=self._environment)
        if normalized in self._providers:
            raise ProviderRegistrationError(
                f"Penyedia '{normalized}' sudah terdaftar. Nama ganda ditolak."
            )
        self._providers[normalized] = provider

    def get(self, name: str) -> AIProvider:
        normalized = name.strip().lower()
        provider = self._providers.get(normalized)
        if provider is None:
            raise ProviderError(
                "provider_unavailable",
                f"Penyedia AI '{name}' tidak tersedia. Gunakan simulasi manual.",
                manual_fallback_available=True,
                retryable=False,
                status_code=503,
            )
        return provider

    def names(self) -> tuple[str, ...]:
        return tuple(self._providers.keys())


def invoke_provider(
    provider: AIProvider,
    context: MinimumContext,
) -> ProviderResponse:
    """Panggil penyedia AI dan validasi keluarannya sebelum alat berjalan."""
    try:
        raw = provider.generate(context)
    except ProviderError:
        raise
    except TimeoutError:
        raise ProviderError(
            "timeout",
            "Layanan asisten melewati batas waktu. Data tetap aman; silakan gunakan simulasi manual.",
            manual_fallback_available=True,
            retryable=True,
            status_code=504,
        ) from None
    except Exception:
        raise ProviderError(
            "provider_unavailable",
            "Layanan asisten sedang tidak tersedia. Data tetap aman; silakan gunakan simulasi manual.",
            manual_fallback_available=True,
            retryable=True,
            status_code=503,
        ) from None

    payload = raw.model_dump(mode="json") if isinstance(raw, ProviderResponse) else raw
    if not isinstance(payload, dict):
        raise ProviderError(
            "malformed_output",
            "Format jawaban asisten tidak sesuai. Silakan gunakan simulasi manual.",
            manual_fallback_available=True,
            retryable=False,
            status_code=502,
        )
    return validate_provider_response(payload, allowed_tools=context.allowed_tools)
