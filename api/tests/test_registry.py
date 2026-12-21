"""Uji registrasi modul dan penolakan nama modul ganda."""

from fastapi import APIRouter
from fastapi.testclient import TestClient
import pytest

from app.config import Settings
from app.http.registry import ModuleRegistrationError, ModuleRegistry
from app.main import create_app

VALID_TEST_ENV = {
    "ARSA_ENV": "test",
    "ARSA_DATABASE_URL": "sqlite:///:memory:",
    "ARSA_ALLOWED_ORIGINS": "http://127.0.0.1:3000",
}


def test_register_and_mount_module():
    registry = ModuleRegistry()
    router = APIRouter()

    @router.get("/ping")
    def _ping():
        return {"ok": True}

    spec = registry.register("profiles", router, prefix="/profiles")
    assert spec.name == "profiles"
    assert spec.prefix == "/profiles"
    assert spec.version == "v1"
    assert registry.names() == ("profiles",)
    assert registry.get("PROFILES") == spec

    app = create_app(Settings.from_env(VALID_TEST_ENV), registry=registry)
    client = TestClient(app)

    assert client.get("/v1/profiles/ping").json() == {"ok": True}
    assert client.get("/v1/health/ready").json() == {"ready": True}
    assert set(app.state.registry.names()) == {"profiles", "health"}


@pytest.mark.parametrize(
    ("first_name", "second_name"),
    [
        ("profiles", "profiles"),
        ("profiles", "PROFILES"),
        ("risk_engine", " risk_engine "),
    ],
)
def test_duplicate_module_name_is_rejected(first_name: str, second_name: str):
    registry = ModuleRegistry()
    registry.register(first_name, APIRouter(), prefix="/a")

    with pytest.raises(ModuleRegistrationError, match="ganda"):
        registry.register(second_name, APIRouter(), prefix="/b")


@pytest.mark.parametrize(
    ("name", "prefix", "version"),
    [
        ("", "/ok", "v1"),
        ("1bad", "/ok", "v1"),
        ("bad name", "/ok", "v1"),
        ("ok", "no-leading-slash", "v1"),
        ("ok", "/trailing/", "v1"),
        ("ok", "/ok", "1"),
        ("ok", "/ok", "v0"),
    ],
)
def test_invalid_module_spec_is_rejected(name: str, prefix: str, version: str):
    registry = ModuleRegistry()
    with pytest.raises(ModuleRegistrationError):
        registry.register(name, APIRouter(), prefix=prefix, version=version)


def test_default_app_registers_health_module():
    app = create_app(Settings.from_env(VALID_TEST_ENV))
    assert app.state.registry.names() == ("health",)
