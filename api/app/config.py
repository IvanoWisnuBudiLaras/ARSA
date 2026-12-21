"""Pembacaan konfigurasi lingkungan dengan kegagalan aman."""

from __future__ import annotations

from dataclasses import dataclass, field
import ipaddress
import os
from typing import Mapping
from urllib.parse import urlsplit

VALID_ENVS = frozenset({"development", "test", "staging", "production"})
PROD_DB_SCHEMES = frozenset({"postgresql", "postgres"})
DEV_DB_SCHEMES = frozenset({"sqlite"})


class ConfigurationError(ValueError):
    """Dilempar saat konfigurasi wajib tidak tersedia atau tidak valid."""


def _validate_database_url(raw_env: str, database_url: str) -> None:
    if not database_url:
        raise ConfigurationError("Konfigurasi ARSA_DATABASE_URL wajib diisi.")

    try:
        parsed = urlsplit(database_url)
        _ = parsed.port
    except ValueError:
        raise ConfigurationError("Format ARSA_DATABASE_URL tidak valid.") from None

    scheme = parsed.scheme.lower()
    if not scheme:
        raise ConfigurationError(
            "Format ARSA_DATABASE_URL tidak valid karena skema database tidak ditemukan."
        )

    allowed_schemes = (
        PROD_DB_SCHEMES if raw_env == "production" else (PROD_DB_SCHEMES | DEV_DB_SCHEMES)
    )
    if scheme not in allowed_schemes:
        if raw_env == "production":
            raise ConfigurationError(
                "Skema ARSA_DATABASE_URL tidak diizinkan untuk produksi. Gunakan postgresql:// atau postgres://."
            )
        raise ConfigurationError(
            "Skema ARSA_DATABASE_URL tidak dikenali. Gunakan postgresql://, postgres://, atau sqlite://."
        )

    if scheme in PROD_DB_SCHEMES:
        if not parsed.hostname or not parsed.path.strip("/"):
            raise ConfigurationError(
                "Format ARSA_DATABASE_URL untuk PostgreSQL harus menyertakan host dan nama database."
            )
        if any(ch.isspace() for ch in parsed.hostname) or "*" in parsed.hostname:
            raise ConfigurationError(
                "Format ARSA_DATABASE_URL tidak valid karena host tidak boleh memuat spasi atau wildcard."
            )
        if parsed.port is not None and parsed.port == 0:
            raise ConfigurationError(
                "Format ARSA_DATABASE_URL tidak valid. Gunakan port 1-65535."
            )
    elif scheme == "sqlite":
        if not parsed.path:
            raise ConfigurationError(
                "Format ARSA_DATABASE_URL untuk SQLite harus menyertakan lokasi berkas atau :memory:."
            )


def _validate_origin(raw_env: str, origin: str) -> str:
    if origin == "*":
        raise ConfigurationError(
            "Origin wildcard (*) pada ARSA_ALLOWED_ORIGINS tidak diizinkan."
        )

    try:
        parsed = urlsplit(origin)
        port = parsed.port
    except ValueError:
        raise ConfigurationError(
            "Format ARSA_ALLOWED_ORIGINS tidak valid. Gunakan origin http:// atau https:// lengkap."
        ) from None

    scheme = parsed.scheme.lower()
    if scheme not in {"http", "https"}:
        raise ConfigurationError(
            "Format ARSA_ALLOWED_ORIGINS tidak valid. Gunakan origin http:// atau https:// lengkap."
        )
    if parsed.username is not None or parsed.password is not None or "@" in parsed.netloc:
        raise ConfigurationError(
            "ARSA_ALLOWED_ORIGINS tidak boleh memuat informasi pengguna."
        )
    hostname = parsed.hostname
    if not hostname:
        raise ConfigurationError(
            "Format ARSA_ALLOWED_ORIGINS tidak valid karena host tidak ditemukan."
        )
    if any(ch.isspace() for ch in hostname) or "*" in hostname:
        raise ConfigurationError(
            "ARSA_ALLOWED_ORIGINS tidak boleh memuat spasi atau wildcard."
        )
    if any(ord(ch) > 127 for ch in hostname):
        raise ConfigurationError(
            "ARSA_ALLOWED_ORIGINS wajib menggunakan host ASCII/punycode (sesuai header Origin browser)."
        )
    if parsed.path not in {"", "/"} or parsed.query or parsed.fragment:
        raise ConfigurationError(
            "ARSA_ALLOWED_ORIGINS hanya boleh berisi skema, host, dan port opsional tanpa path."
        )
    if raw_env == "production" and scheme != "https":
        raise ConfigurationError(
            "ARSA_ALLOWED_ORIGINS pada lingkungan produksi wajib menggunakan https://."
        )
    if port is not None and port == 0:
        raise ConfigurationError(
            "Format ARSA_ALLOWED_ORIGINS tidak valid. Gunakan port 1-65535."
        )

    default_port = 443 if scheme == "https" else 80
    try:
        if ":" in hostname:
            host_part = f"[{ipaddress.ip_address(hostname).compressed}]"
        else:
            host_part = hostname.lower()
    except ValueError:
        raise ConfigurationError(
            "Format ARSA_ALLOWED_ORIGINS tidak valid. Gunakan origin http:// atau https:// lengkap."
        ) from None
    if port is not None and port != default_port:
        return f"{scheme}://{host_part}:{port}"
    return f"{scheme}://{host_part}"


@dataclass(frozen=True)
class Settings:
    env: str
    database_url: str = field(repr=False)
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
        _validate_database_url(raw_env, database_url)

        raw_origins = env_map.get("ARSA_ALLOWED_ORIGINS", "").strip()
        if not raw_origins:
            raise ConfigurationError("Konfigurasi ARSA_ALLOWED_ORIGINS wajib diisi.")

        parsed_origins = [
            _validate_origin(raw_env, origin.strip())
            for origin in raw_origins.split(",")
            if origin.strip()
        ]
        if not parsed_origins:
            raise ConfigurationError(
                "ARSA_ALLOWED_ORIGINS harus berisi minimal satu origin yang valid."
            )

        return cls(
            env=raw_env,
            database_url=database_url,
            allowed_origins=tuple(parsed_origins),
        )
