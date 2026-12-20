"""Pembacaan konfigurasi lingkungan dengan kegagalan aman."""

from __future__ import annotations

from dataclasses import dataclass
import os
from typing import Mapping

VALID_ENVS = frozenset({"development", "test", "staging", "production"})


class ConfigurationError(ValueError):
    """Dilempar saat konfigurasi wajib tidak tersedia atau tidak valid."""


@dataclass(frozen=True)
class Settings:
    env: str
    database_url: str
    allowed_origins: tuple[str, ...]

    @classmethod
    def from_env(cls, source: Mapping[str, str] | None = None) -> "Settings":
        env_map = os.environ if source is None else source

        raw_env = env_map.get("ARSA_ENV", "").strip().lower()
        if not raw_env:
            raise ConfigurationError(
                "Konfigurasi ARSA_ENV wajib diisi (development, test, staging, atau production)."
            )
        if raw_env not in VALID_ENVS:
            raise ConfigurationError(
                "Nilai ARSA_ENV tidak dikenali. Gunakan development, test, staging, atau production."
            )

        database_url = env_map.get("ARSA_DATABASE_URL", "").strip()
        if not database_url:
            raise ConfigurationError("Konfigurasi ARSA_DATABASE_URL wajib diisi.")

        if raw_env == "production" and database_url.startswith("sqlite:"):
            raise ConfigurationError(
                "Lingkungan produksi memerlukan database bersama, bukan SQLite lokal."
            )

        raw_origins = env_map.get("ARSA_ALLOWED_ORIGINS", "").strip()
        if not raw_origins:
            raise ConfigurationError("Konfigurasi ARSA_ALLOWED_ORIGINS wajib diisi.")

        allowed_origins = tuple(
            origin.strip().rstrip("/")
            for origin in raw_origins.split(",")
            if origin.strip()
        )
        if not allowed_origins:
            raise ConfigurationError(
                "ARSA_ALLOWED_ORIGINS harus berisi minimal satu origin yang valid."
            )
        if raw_env == "production" and "*" in allowed_origins:
            raise ConfigurationError(
                "Origin wildcard (*) tidak diizinkan pada lingkungan produksi."
            )

        return cls(
            env=raw_env,
            database_url=database_url,
            allowed_origins=allowed_origins,
        )
