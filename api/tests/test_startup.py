"""Uji startup API, validasi konfigurasi aman, dan kontrak kesalahan OpenAPI."""

from uuid import UUID

import fastapi
from fastapi.testclient import TestClient
from pydantic import BaseModel
import pytest

from app.config import ConfigurationError, Settings
from app.main import create_app

VALID_TEST_ENV = {
    "ARSA_ENV": "test",
    "ARSA_DATABASE_URL": "sqlite:///:memory:",
    "ARSA_ALLOWED_ORIGINS": "http://127.0.0.1:3000",
}

ALLOWED_ERROR_KEYS = {"code", "message", "request_id", "field"}


def _assert_openapi_error(response, expected_status: int, expected_code: str) -> dict:
    assert response.status_code == expected_status
    body = response.json()
    assert set(body.keys()) <= ALLOWED_ERROR_KEYS
    assert {"code", "message", "request_id"} <= set(body.keys())
    assert body["code"] == expected_code
    UUID(body["request_id"])
    assert response.headers.get("x-request-id") == body["request_id"]
    return body


def test_missing_required_config_fails_safely():
    with pytest.raises(ConfigurationError, match="ARSA_ENV"):
        Settings.from_env({})

    with pytest.raises(ConfigurationError, match="ARSA_DATABASE_URL"):
        Settings.from_env({"ARSA_ENV": "test"})

    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS"):
        Settings.from_env({"ARSA_ENV": "test", "ARSA_DATABASE_URL": "sqlite:///:memory:"})


def test_invalid_env_rejected_without_leaking_value():
    with pytest.raises(ConfigurationError, match="ARSA_ENV") as exc_info:
        Settings.from_env({**VALID_TEST_ENV, "ARSA_ENV": "rahasia-env-tidak-valid"})
    assert "rahasia-env-tidak-valid" not in str(exc_info.value)


@pytest.mark.parametrize(
    "bad_url",
    [
        "invalid",
        "sqlite:///./prod.db",
        "sqlite+pysqlite:///local.db",
        "mysql://user@db.example.invalid/arsa",
        "postgresql:///arsa",
        "postgresql://db.example.invalid",
        "postgresql://db.example.invalid:abc/arsa",
        "postgresql://db.example.invalid:99999/arsa",
        "http://[invalid",
    ],
)
def test_production_rejects_invalid_or_unsupported_database_urls(bad_url: str):
    with pytest.raises(ConfigurationError, match="ARSA_DATABASE_URL") as exc_info:
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": bad_url,
                "ARSA_ALLOWED_ORIGINS": "https://app.example.invalid",
            }
        )
    assert bad_url not in str(exc_info.value)


def test_production_accepts_valid_postgresql_and_https_origin():
    settings = Settings.from_env(
        {
            "ARSA_ENV": "production",
            "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid:5432/arsa",
            "ARSA_ALLOWED_ORIGINS": "https://app.example.invalid",
        }
    )
    assert settings.env == "production"
    assert settings.allowed_origins == ("https://app.example.invalid",)


def test_production_rejects_wildcard_and_http_origin():
    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS"):
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
                "ARSA_ALLOWED_ORIGINS": "*",
            }
        )

    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS"):
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
                "ARSA_ALLOWED_ORIGINS": "http://app.example.invalid",
            }
        )

    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS"):
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
                "ARSA_ALLOWED_ORIGINS": "https://app.example.invalid:abc",
            }
        )


def test_create_app_fails_fast_when_env_is_invalid(monkeypatch):
    monkeypatch.setenv("ARSA_ENV", "production")
    monkeypatch.setenv("ARSA_DATABASE_URL", "invalid")
    monkeypatch.setenv("ARSA_ALLOWED_ORIGINS", "https://app.example.invalid")
    with pytest.raises(ConfigurationError, match="ARSA_DATABASE_URL"):
        create_app()


def test_readiness_returns_200_with_uuid_request_id():
    app = create_app(Settings.from_env(VALID_TEST_ENV))
    client = TestClient(app)

    response = client.get("/v1/readiness", headers={"X-Request-ID": "bukan-uuid"})
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}
    UUID(response.headers["x-request-id"])
    assert response.headers["x-request-id"] != "bukan-uuid"


def test_production_hides_docs_and_has_no_test_endpoints():
    settings = Settings(
        env="production",
        database_url="postgresql://user@db.example.invalid/arsa",
        allowed_origins=("https://app.example.invalid",),
    )
    app = create_app(settings)
    client = TestClient(app)

    for path in ("/docs", "/mock", "/debug", "/seed", "/api/test"):
        response = client.get(path)
        _assert_openapi_error(response, 404, "NOT_FOUND")


def test_error_contracts_422_and_503_preserve_request_id_and_cors():
    assert fastapi.__version__ == "0.168.3"

    settings = Settings(
        env="test",
        database_url="sqlite:///:memory:",
        allowed_origins=("https://allowed.example.invalid",),
    )
    app = create_app(settings)

    class SamplePayload(BaseModel):
        amount: int

    # Rute khusus tes di modul tests/, bukan di aplikasi produksi.
    @app.post("/__test__/validate")
    def _validate(payload: SamplePayload):
        return {"amount": payload.amount}

    @app.get("/__test__/boom")
    def _boom():
        raise RuntimeError("secret-internal-boom")

    @app.get("/__test__/auth-required")
    def _auth_required():
        from fastapi import HTTPException

        raise HTTPException(
            status_code=401,
            detail="Sesi diperlukan.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    client = TestClient(app, raise_server_exceptions=False)

    res_401 = client.get(
        "/__test__/auth-required",
        headers={"Origin": "https://allowed.example.invalid"},
    )
    _assert_openapi_error(res_401, 401, "UNAUTHENTICATED")
    assert res_401.headers.get("www-authenticate") == "Bearer"

    res_422 = client.post(
        "/__test__/validate",
        json={},
        headers={
            "Origin": "https://allowed.example.invalid",
            "X-Request-ID": "invalid-request-id",
        },
    )
    body_422 = _assert_openapi_error(res_422, 422, "VALIDATION_ERROR")
    assert body_422["field"] == "amount"
    assert res_422.headers.get("access-control-allow-origin") == "https://allowed.example.invalid"

    res_503 = client.get(
        "/__test__/boom",
        headers={
            "Origin": "https://allowed.example.invalid",
            "X-Request-ID": "11111111-1111-4111-8111-111111111111",
        },
    )
    body_503 = _assert_openapi_error(res_503, 503, "SERVICE_UNAVAILABLE")
    assert body_503["request_id"] == "11111111-1111-4111-8111-111111111111"
    assert "secret-internal-boom" not in res_503.text
    assert res_503.headers.get("access-control-allow-origin") == "https://allowed.example.invalid"

    res_503_denied = client.get(
        "/__test__/boom",
        headers={"Origin": "https://evil.example.invalid"},
    )
    _assert_openapi_error(res_503_denied, 503, "SERVICE_UNAVAILABLE")
    assert "access-control-allow-origin" not in res_503_denied.headers
