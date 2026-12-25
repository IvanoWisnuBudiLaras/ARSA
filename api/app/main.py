"""Titik masuk aplikasi FastAPI ARSA."""

from __future__ import annotations

import logging
from uuid import UUID, uuid4

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import Settings
from app.http.contracts import HealthReadyContract
from app.http.errors import ApiError, error_payload
from app.http.registry import ModuleRegistry

logger = logging.getLogger("arsa.api")

_SAFE_500_MESSAGE = "Terjadi kesalahan pada layanan. Coba lagi beberapa saat."
_SAFE_503_MESSAGE = "Layanan sedang tidak dapat memproses permintaan. Coba lagi beberapa saat."


def _resolve_request_id(request: Request) -> str:
    existing = getattr(request.state, "request_id", None)
    if existing:
        return str(existing)
    raw = request.headers.get("X-Request-ID", "").strip()
    if raw:
        try:
            return str(UUID(raw))
        except ValueError:
            pass
    request_id = str(uuid4())
    request.state.request_id = request_id
    return request_id


def _attach_response_headers(
    response: JSONResponse,
    request: Request,
    request_id: str,
    allowed_origins: tuple[str, ...],
) -> JSONResponse:
    response.headers["X-Request-ID"] = request_id
    origin = request.headers.get("Origin", "").strip().rstrip("/")
    if origin and origin in allowed_origins:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        existing_expose = response.headers.get("Access-Control-Expose-Headers", "")
        expose_parts = [part.strip() for part in existing_expose.split(",") if part.strip()]
        if "X-Request-ID" not in expose_parts:
            expose_parts.append("X-Request-ID")
        response.headers["Access-Control-Expose-Headers"] = ", ".join(expose_parts)
        existing_vary = response.headers.get("Vary", "")
        vary_parts = [part.strip() for part in existing_vary.split(",") if part.strip()]
        if "Origin" not in vary_parts:
            vary_parts.append("Origin")
        response.headers["Vary"] = ", ".join(vary_parts)
    return response


def create_app(
    settings: Settings | None = None,
    registry: ModuleRegistry | None = None,
) -> FastAPI:
    active_settings = Settings.from_env() if settings is None else settings

    app = FastAPI(
        title="ARSA API",
        version="0.1.0",
        docs_url="/docs" if active_settings.env == "development" else None,
        openapi_url="/openapi.json" if active_settings.env == "development" else None,
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(active_settings.allowed_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Idempotency-Key", "X-CSRF-Token", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )

    def _unexpected_error_response(request: Request, exc: Exception) -> JSONResponse:
        request_id = _resolve_request_id(request)
        route = request.scope.get("route")
        route_pattern = getattr(route, "path", "<unmatched>")
        logger.error(
            "unhandled_exception request_id=%s method=%s route=%s error_type=%s",
            request_id,
            request.method,
            route_pattern,
            type(exc).__name__,
        )
        response = JSONResponse(
            status_code=500,
            content=error_payload(
                "INTERNAL_ERROR",
                _SAFE_500_MESSAGE,
                request_id,
            ),
        )
        return _attach_response_headers(
            response, request, request_id, active_settings.allowed_origins
        )

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next):
        request_id = _resolve_request_id(request)
        try:
            response = await call_next(request)
        except Exception as exc:
            return _unexpected_error_response(request, exc)
        response.headers["X-Request-ID"] = request_id
        return response

    @app.exception_handler(ApiError)
    async def handle_api_error(request: Request, exc: ApiError):
        request_id = _resolve_request_id(request)
        response = JSONResponse(
            status_code=exc.status_code,
            content=error_payload(exc.code, exc.message, request_id, field=exc.field),
            headers=exc.headers,
        )
        return _attach_response_headers(
            response, request, request_id, active_settings.allowed_origins
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(request: Request, exc: StarletteHTTPException):
        request_id = _resolve_request_id(request)
        code = "HTTP_ERROR"
        message = str(exc.detail)
        if exc.status_code == 404:
            code = "NOT_FOUND"
        elif exc.status_code == 401:
            code = "UNAUTHENTICATED"
        elif exc.status_code == 403:
            code = "FORBIDDEN"
        elif exc.status_code == 503:
            code = "SERVICE_UNAVAILABLE"
            message = _SAFE_503_MESSAGE
        elif exc.status_code >= 500:
            code = "INTERNAL_ERROR"
            message = _SAFE_500_MESSAGE
        if exc.status_code >= 500:
            route = request.scope.get("route")
            route_pattern = getattr(route, "path", "<unmatched>")
            logger.error(
                "http_error status=%s request_id=%s method=%s route=%s",
                exc.status_code,
                request_id,
                request.method,
                route_pattern,
            )
        response = JSONResponse(
            status_code=exc.status_code,
            content=error_payload(code, message, request_id),
            headers=exc.headers,
        )
        return _attach_response_headers(
            response, request, request_id, active_settings.allowed_origins
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_exception(request: Request, exc: RequestValidationError):
        request_id = _resolve_request_id(request)
        first_error = exc.errors()[0] if exc.errors() else None
        field: str | None = None
        if first_error and first_error.get("loc"):
            loc_parts = [
                str(part) for part in first_error["loc"] if part not in {"body", "query", "path", "header"}
            ]
            if loc_parts:
                field = ".".join(loc_parts)
        response = JSONResponse(
            status_code=422,
            content=error_payload(
                "VALIDATION_ERROR",
                "Masukan permintaan tidak valid. Periksa kembali data yang dikirim.",
                request_id,
                field=field,
            ),
        )
        return _attach_response_headers(
            response, request, request_id, active_settings.allowed_origins
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(request: Request, exc: Exception):
        return _unexpected_error_response(request, exc)

    active_registry = ModuleRegistry() if registry is None else registry
    if active_registry.get("health") is None:
        health_router = APIRouter(tags=["health"])

        @health_router.get("/ready", response_model=HealthReadyContract)
        def readiness() -> HealthReadyContract:
            """Status kesiapan proses FastAPI dan validitas konfigurasi saat startup.

            Sesuai docs/api/openapi.yaml#/paths/~1health~1ready.
            Catatan: konektivitas database belum diperiksa pada lingkup #4 (CORE-01)
            dan akan ditambahkan bersama koneksi PostgreSQL pada #7 (CORE-05).
            """
            return HealthReadyContract(ready=True)

        active_registry.register("health", health_router, prefix="/health")

    active_registry.mount(app)
    app.state.registry = active_registry

    return app
