"""Titik masuk aplikasi FastAPI ARSA."""

from __future__ import annotations

from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import Settings
from app.http.errors import error_payload


def create_app(settings: Settings | None = None) -> FastAPI:
    active_settings = Settings.from_env() if settings is None else settings

    app = FastAPI(
        title="ARSA API",
        version="0.1.0",
        docs_url="/docs" if active_settings.env == "development" else None,
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(active_settings.allowed_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Idempotency-Key", "X-CSRF-Token", "X-Request-ID"],
    )

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(request: Request, exc: StarletteHTTPException):
        request_id = getattr(request.state, "request_id", str(uuid4()))
        code = "HTTP_ERROR"
        if exc.status_code == 404:
            code = "NOT_FOUND"
        elif exc.status_code == 401:
            code = "UNAUTHENTICATED"
        elif exc.status_code == 403:
            code = "FORBIDDEN"
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload(code, str(exc.detail), request_id),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", str(uuid4()))
        return JSONResponse(
            status_code=503,
            content=error_payload(
                "SERVICE_UNAVAILABLE",
                "Layanan sedang tidak dapat memproses permintaan. Coba lagi beberapa saat.",
                request_id,
            ),
        )

    @app.get("/v1/readiness")
    def readiness() -> dict[str, str]:
        """Status kesiapan umum layanan tanpa membocorkan konfigurasi atau data usaha."""
        return {"status": "ready"}

    return app
