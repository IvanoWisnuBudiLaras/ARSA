"""Format respons kesalahan standar sesuai docs/api/openapi.yaml#/components/schemas/Error."""

from __future__ import annotations

from typing import Any, Mapping


class ApiError(Exception):
    """Galat terkontrol yang diserialisasi ke kontrak Error OpenAPI."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        *,
        field: str | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.field = field
        self.headers = dict(headers) if headers else None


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
