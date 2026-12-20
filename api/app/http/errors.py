"""Format respons kesalahan standar sesuai docs/api/openapi.yaml#/components/schemas/Error."""

from __future__ import annotations

from typing import Any


def error_payload(
    code: str,
    message: str,
    request_id: str,
    field: str | None = None,
) -> dict[str, Any]:
    body: dict[str, Any] = {
        "code": code,
        "message": message,
        "request_id": request_id,
    }
    if field:
        body["field"] = field
    return body
