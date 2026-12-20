"""Uji startup API, validasi konfigurasi aman, dan ketiadaan endpoint tiruan."""

from fastapi.testclient import TestClient
import pytest

from app.config import ConfigurationError, Settings
from app.main import create_app

VALID_TEST_ENV = {
    "ARSA_ENV": "test",
    "ARSA_DATABASE_URL": "sqlite:///:memory:",
    "ARSA_ALLOWED_ORIGINS": "http://127.0.0.1:3000",
}


def test_missing_required_config_fails_safely():
    with pytest.raises(ConfigurationError, match="ARSA_ENV"):
        Settings.from_env({})

    with pytest.raises(ConfigurationError, match="ARSA_DATABASE_URL"):
        Settings.from_env({"ARSA_ENV": "test"})

    with pytest.raises(ConfigurationError, match="ARSA_ALLOWED_ORIGINS"):
        Settings.from_env({"ARSA_ENV": "test", "ARSA_DATABASE_URL": "sqlite:///:memory:"})


def test_invalid_env_rejected():
    with pytest.raises(ConfigurationError, match="ARSA_ENV"):
        Settings.from_env({**VALID_TEST_ENV, "ARSA_ENV": "unknown"})


def test_production_rejects_sqlite_and_wildcard_origin():
    with pytest.raises(ConfigurationError, match="SQLite"):
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "sqlite:///./prod.db",
                "ARSA_ALLOWED_ORIGINS": "https://app.example.invalid",
            }
        )

    with pytest.raises(ConfigurationError, match="wildcard"):
        Settings.from_env(
            {
                "ARSA_ENV": "production",
                "ARSA_DATABASE_URL": "postgresql://user@db.example.invalid/arsa",
                "ARSA_ALLOWED_ORIGINS": "*",
            }
        )


def test_readiness_returns_200_with_request_id():
    app = create_app(Settings.from_env(VALID_TEST_ENV))
    client = TestClient(app)
    response = client.get("/v1/readiness")

    assert response.status_code == 200
    assert response.json() == {"status": "ready"}
    assert "x-request-id" in response.headers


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
        assert response.status_code == 404
        body = response.json()
        assert body["code"] == "NOT_FOUND"
        assert "request_id" in body
