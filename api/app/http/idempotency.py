"""Kontrol idempotensi per usaha, aktor, dan operasi sesuai docs/TSD.md."""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass
import hashlib
import json
import threading
from typing import Any, Callable
from uuid import UUID

from app.http.errors import ApiError

IDEMPOTENCY_HEADER = "Idempotency-Key"


class IdempotencyConflictError(ApiError):
    """Dilempar saat kunci sama dipakai dengan muatan permintaan berbeda."""

    def __init__(self) -> None:
        super().__init__(
            409,
            "IDEMPOTENCY_CONFLICT",
            "Kunci idempotensi sudah dipakai untuk permintaan dengan isi berbeda.",
        )


class IdempotencyInProgressError(ApiError):
    """Dilempar saat permintaan dengan kunci sama masih diproses."""

    def __init__(self) -> None:
        super().__init__(
            409,
            "IDEMPOTENCY_IN_PROGRESS",
            "Permintaan dengan kunci ini masih diproses. Periksa hasil beberapa saat lagi.",
        )


@dataclass(frozen=True)
class IdempotencyScope:
    business_id: UUID
    actor_id: UUID
    operation: str
    key: UUID


@dataclass(frozen=True)
class IdempotencyResult:
    status_code: int
    body: dict[str, Any]
    replayed: bool


@dataclass
class _Entry:
    fingerprint: str
    state: str
    status_code: int | None = None
    body: dict[str, Any] | None = None


def parse_idempotency_key(raw: str | None) -> UUID:
    """Validasi header Idempotency-Key sebagai UUID."""
    if not raw or not raw.strip():
        raise ApiError(
            422,
            "VALIDATION_ERROR",
            "Header Idempotency-Key wajib diisi dengan UUID.",
            field=IDEMPOTENCY_HEADER,
        )
    try:
        return UUID(raw.strip())
    except ValueError:
        raise ApiError(
            422,
            "VALIDATION_ERROR",
            "Header Idempotency-Key harus berupa UUID yang valid.",
            field=IDEMPOTENCY_HEADER,
        ) from None


def build_request_fingerprint(method: str, path: str, payload: Any) -> str:
    """Hitung sidik SHA-256 kanonis dari metode, rute, dan payload JSON."""
    canonical_payload = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    digest_input = f"{method.upper()}\n{path}\n{canonical_payload}".encode("utf-8")
    return hashlib.sha256(digest_input).hexdigest()


class InMemoryIdempotencyStore:
    """Penyimpanan idempotensi atomik di memori untuk isolasi kontrak dan uji lokal.

    Implementasi persisten PostgreSQL disambungkan pada lingkup #7 (CORE-05).
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._entries: dict[IdempotencyScope, _Entry] = {}

    def execute(
        self,
        scope: IdempotencyScope,
        fingerprint: str,
        action: Callable[[], tuple[int, dict[str, Any]]],
    ) -> IdempotencyResult:
        with self._lock:
            existing = self._entries.get(scope)
            if existing is not None:
                if existing.fingerprint != fingerprint:
                    raise IdempotencyConflictError()
                if existing.state == "in_progress":
                    raise IdempotencyInProgressError()
                assert existing.status_code is not None and existing.body is not None
                return IdempotencyResult(
                    status_code=existing.status_code,
                    body=deepcopy(existing.body),
                    replayed=True,
                )
            self._entries[scope] = _Entry(fingerprint=fingerprint, state="in_progress")

        try:
            status_code, body = action()
        except Exception:
            with self._lock:
                self._entries.pop(scope, None)
            raise

        stored_body = deepcopy(body)
        with self._lock:
            self._entries[scope] = _Entry(
                fingerprint=fingerprint,
                state="completed",
                status_code=status_code,
                body=stored_body,
            )
        return IdempotencyResult(
            status_code=status_code,
            body=deepcopy(stored_body),
            replayed=False,
        )
