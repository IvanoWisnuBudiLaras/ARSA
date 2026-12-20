"""Format respons kesalahan standar sesuai TSD dan OpenAPI."""

from __future__ import annotations

from typing import Any


def error_payload(
    code: str,
    message: str,
    request_id: str,
    fields: dict[str, str] | None = None,
) -> dict[str, Any]:
    body: dict[str, Any] = {
        "code": code,
        "message": message,
        "request_id": request_id,
    }
    if fields:
        body["fields"] = fields
    return body
