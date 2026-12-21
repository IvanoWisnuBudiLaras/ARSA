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
        "postgresql://db.example.invalid:0/arsa",
        "postgresql://db example.invalid/arsa",
        "postgresql://*.example.invalid/arsa",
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
    assert "db.example.invalid" not in repr(settings)
    assert "postgresql://" not in repr(settings)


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


@pytest.mark.parametrize(
    ("raw_origin", "expected_origin"),
    [
        ("https://app.example.invalid", "https://app.example.invalid"),
        ("https://app.example.invalid:443", "https://app.example.invalid"),
        ("https://APP.EXAMPLE.INVALID:443", "https://app.example.invalid"),
        ("https://APP.EXAMPLE.INVALID:8443", "https://app.example.invalid:8443"),
        ("https://[2001:DB8::1]:443", "https://[2001:db8::1]"),
        ("https://[2001:DB8::1]:8443", "https://[2001:db8::1]:8443"),
        ("https://[0:0:0:0:0:0:0:1]:443", "https://[::1]"),
        ("https://[0:0:0:0:0:0:0:1]:8443", "https://[::1]:8443"),
        ("https://xn--fa-hia.example", "https://xn--fa-hia.example"),
        ("https://xn--bcher-kva.example", "https://xn--bcher-kva.example"),
    ],
)
def test_origin_normalization_preserves_nonstandard_port_and_ipv6(
    raw_origin: str, expected_origin: str
):
    settings = Settings.from_env(
        {
            "ARSA_ENV": "production",
            "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
            "ARSA_ALLOWED_ORIGINS": raw_origin,
        }
    )
    assert settings.allowed_origins == (expected_origin,)


def test_http_default_port_normalized_in_test_env():
    settings = Settings.from_env(
        {
            "ARSA_ENV": "test",
            "ARSA_DATABASE_URL": "sqlite:///:memory:",
            "ARSA_ALLOWED_ORIGINS": "http://LOCALHOST:80,http://[::1]:3000",
        }
    )
    assert settings.allowed_origins == ("http://localhost", "http://[::1]:3000")


@pytest.mark.parametrize(
    "bad_origin",
    [
        "https://:443",
        "https://",
        "https://user:pass@app.example.invalid",
        "https://user@app.example.invalid",
        "https://@app.example.invalid",
        "https://app.example.invalid:0",
        "https://*.example.invalid",
        "https://app example.invalid",
        "https://faß.example",
        "https://bücher.example",
    ],
)
def test_origin_rejects_empty_host_userinfo_and_port_zero(bad_origin: str):
    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS") as exc_info:
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
                "ARSA_ALLOWED_ORIGINS": bad_origin,
            }
        )
    assert bad_origin not in str(exc_info.value)


@pytest.mark.parametrize(
    ("configured_origin", "request_origin", "expected_status"),
    [
        ("https://app.example.invalid", "https://app.example.invalid", 200),
        ("https://app.example.invalid:443", "https://app.example.invalid", 200),
        ("https://APP.EXAMPLE.INVALID:443", "https://app.example.invalid", 200),
        ("https://app.example.invalid:8443", "https://app.example.invalid:8443", 200),
        ("https://app.example.invalid:8443", "https://app.example.invalid", 400),
        ("https://app.example.invalid:8443", "https://other.example.invalid:8443", 400),
    ],
)
def test_cors_preflight_matches_normalized_origin_and_nonstandard_port(
    configured_origin: str, request_origin: str, expected_status: int
):
    settings = Settings.from_env(
        {
            "ARSA_ENV": "production",
            "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
            "ARSA_ALLOWED_ORIGINS": configured_origin,
        }
    )
    app = create_app(settings)
    client = TestClient(app)

    response = client.options(
        "/v1/health/ready",
        headers={
            "Origin": request_origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == expected_status
    if expected_status == 200:
        assert response.headers.get("access-control-allow-origin") == request_origin
    else:
        assert "access-control-allow-origin" not in response.headers


def test_cors_punycode_allows_exact_origin_and_denies_confusable():
    settings = Settings.from_env(
        {
            "ARSA_ENV": "production",
            "ARSA_DATABASE_URL": "postgresql://app@db.example.invalid/arsa",
            "ARSA_ALLOWED_ORIGINS": "https://xn--fa-hia.example",
        }
    )
    client = TestClient(create_app(settings))

    for method in ("OPTIONS", "GET"):
        headers_ok = {"Origin": "https://xn--fa-hia.example"}
        headers_bad = {"Origin": "https://fass.example"}
        if method == "OPTIONS":
            headers_ok["Access-Control-Request-Method"] = "GET"
            headers_bad["Access-Control-Request-Method"] = "GET"

        res_ok = client.request(method, "/v1/health/ready", headers=headers_ok)
        assert res_ok.status_code == 200
        assert res_ok.headers.get("access-control-allow-origin") == "https://xn--fa-hia.example"
        assert res_ok.headers.get("access-control-allow-credentials") == "true"

        res_bad = client.request(method, "/v1/health/ready", headers=headers_bad)
        assert "access-control-allow-origin" not in res_bad.headers
        if method == "OPTIONS":
            assert res_bad.status_code == 400
        else:
            assert "X-Request-ID" in res_ok.headers.get("access-control-expose-headers", "")


def test_create_app_fails_fast_when_env_is_invalid(monkeypatch):
    monkeypatch.setenv("ARSA_ENV", "production")
    monkeypatch.setenv("ARSA_DATABASE_URL", "invalid")
    monkeypatch.setenv("ARSA_ALLOWED_ORIGINS", "https://app.example.invalid")
    with pytest.raises(ConfigurationError, match="ARSA_DATABASE_URL"):
        create_app()


def test_readiness_returns_200_with_uuid_request_id():
    app = create_app(Settings.from_env(VALID_TEST_ENV))
    client = TestClient(app)

    response = client.get("/v1/health/ready", headers={"X-Request-ID": "bukan-uuid"})
    assert response.status_code == 200
    assert response.json() == {"ready": True}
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

    for path in ("/docs", "/openapi.json", "/mock", "/debug", "/seed", "/api/test"):
        response = client.get(path)
        _assert_openapi_error(response, 404, "NOT_FOUND")


def test_fastapi_matches_lockfile_version():
    assert fastapi.__version__ == "0.168.3"


def test_error_contracts_422_500_and_503_preserve_request_id_and_cors(caplog):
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

    @app.get("/__test__/unavailable")
    def _unavailable():
        from fastapi import HTTPException

        raise HTTPException(
            status_code=503,
            detail="internal-demo-only",
            headers={"Retry-After": "30"},
        )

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
    assert "X-Request-ID" in res_401.headers.get("access-control-expose-headers", "")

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
    assert "X-Request-ID" in res_422.headers.get("access-control-expose-headers", "")

    caplog.clear()
    with caplog.at_level("ERROR", logger="arsa.api"):
        res_503 = client.get(
            "/__test__/unavailable",
            headers={
                "Origin": "https://allowed.example.invalid",
                "X-Request-ID": "22222222-2222-4222-8222-222222222222",
            },
        )
    body_503 = _assert_openapi_error(res_503, 503, "SERVICE_UNAVAILABLE")
    assert body_503["request_id"] == "22222222-2222-4222-8222-222222222222"
    assert "internal-demo-only" not in res_503.text
    assert res_503.headers.get("retry-after") == "30"
    assert res_503.headers.get("access-control-allow-origin") == "https://allowed.example.invalid"
    assert "X-Request-ID" in res_503.headers.get("access-control-expose-headers", "")
    assert len(caplog.records) == 1
    assert "22222222-2222-4222-8222-222222222222" in caplog.records[0].getMessage()
    assert "GET" in caplog.records[0].getMessage()
    assert "/__test__/unavailable" in caplog.records[0].getMessage()

    caplog.clear()
    with caplog.at_level("ERROR", logger="arsa.api"):
        res_500 = client.get(
            "/__test__/boom?token=rahasia-query",
            headers={
                "Origin": "https://allowed.example.invalid",
                "X-Request-ID": "11111111-1111-4111-8111-111111111111",
            },
        )
    body_500 = _assert_openapi_error(res_500, 500, "INTERNAL_ERROR")
    assert body_500["request_id"] == "11111111-1111-4111-8111-111111111111"
    assert "secret-internal-boom" not in res_500.text
    assert res_500.headers.get("access-control-allow-origin") == "https://allowed.example.invalid"
    assert "X-Request-ID" in res_500.headers.get("access-control-expose-headers", "")
    assert len(caplog.records) == 1
    log_msg = caplog.records[0].getMessage()
    assert "11111111-1111-4111-8111-111111111111" in log_msg
    assert "GET" in log_msg
    assert "/__test__/boom" in log_msg
    assert "rahasia-query" not in log_msg
    assert "secret-internal-boom" not in log_msg

    res_500_denied = client.get(
        "/__test__/boom",
        headers={"Origin": "https://evil.example.invalid"},
    )
    _assert_openapi_error(res_500_denied, 500, "INTERNAL_ERROR")
    assert "access-control-allow-origin" not in res_500_denied.headers
    assert "access-control-expose-headers" not in res_500_denied.headers
