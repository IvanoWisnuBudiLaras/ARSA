"""Uji idempotensi per usaha, aktor, dan operasi pada POST berversi."""

from copy import deepcopy
import json
from pathlib import Path
import threading
from uuid import UUID

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
import pytest

from app.config import Settings
from app.http.contracts import ErrorContract, ProfileInputContract
from app.http.idempotency import (
    IdempotencyConflictError,
    IdempotencyInProgressError,
    IdempotencyScope,
    InMemoryIdempotencyStore,
    build_request_fingerprint,
    parse_idempotency_key,
)
from app.http.registry import ModuleRegistry
from app.main import create_app

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "tests" / "contracts" / "fixtures"
WARUNG_FIXTURE = json.loads((FIXTURES_DIR / "warung_nasi.json").read_text(encoding="utf-8"))
KOPI_FIXTURE = json.loads((FIXTURES_DIR / "kedai_kopi.json").read_text(encoding="utf-8"))
VALID_TEST_ENV = {
    "ARSA_ENV": "test",
    "ARSA_DATABASE_URL": "sqlite:///:memory:",
    "ARSA_ALLOWED_ORIGINS": "http://127.0.0.1:3000",
}


def _build_idempotent_test_client():
    store = InMemoryIdempotencyStore()
    calls = {"count": 0}
    registry = ModuleRegistry()
    router = APIRouter()

    @router.post("/businesses/{business_id}/profiles")
    def _create_profile(
        business_id: UUID,
        payload: ProfileInputContract,
        request: Request,
    ):
        key = parse_idempotency_key(request.headers.get("Idempotency-Key"))
        actor_id = UUID(request.headers["X-Actor-ID"])
        dumped = payload.model_dump(mode="json", exclude_none=True)
        scope = IdempotencyScope(
            business_id=business_id,
            actor_id=actor_id,
            operation="createProfile",
            key=key,
        )
        fingerprint = build_request_fingerprint("POST", request.url.path, dumped)

        def _save():
            calls["count"] += 1
            return 201, {
                "profile_id": WARUNG_FIXTURE["api_responses"]["profile"]["profile_id"],
                "save_seq": calls["count"],
                "opening_cash": dumped["opening_cash"],
            }

        result = store.execute(scope, fingerprint, _save)
        return JSONResponse(status_code=result.status_code, content=result.body)

    registry.register("test-idempotency", router, prefix="/__test__")
    app = create_app(Settings.from_env(VALID_TEST_ENV), registry=registry)
    return TestClient(app), calls, store


def test_identical_post_replays_once_changed_payload_409_extra_field_422():
    client, calls, _ = _build_idempotent_test_client()
    business_id = WARUNG_FIXTURE["business"]["business_id"]
    actor_id = WARUNG_FIXTURE["actors"]["pemilik"]
    key = "30000000-0000-4000-8000-000000000001"
    url = f"/v1/__test__/businesses/{business_id}/profiles"
    headers = {"Idempotency-Key": key, "X-Actor-ID": actor_id}

    payload = deepcopy(WARUNG_FIXTURE["client_requests"]["profile_input"])

    first = client.post(url, json=payload, headers=headers)
    second = client.post(url, json=payload, headers=headers)

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.json() == second.json()
    assert calls["count"] == 1

    # Ubah nominal dengan kunci sama -> 409 IDEMPOTENCY_CONFLICT
    modified = deepcopy(payload)
    modified["opening_cash"] = 1_500_000
    conflict = client.post(url, json=modified, headers=headers)
    assert conflict.status_code == 409
    err_409 = ErrorContract.model_validate(conflict.json())
    assert err_409.code == "IDEMPOTENCY_CONFLICT"
    assert calls["count"] == 1

    # Properti asing -> 422 VALIDATION_ERROR sebelum klaim kunci
    extra = deepcopy(payload)
    extra["properti_asing"] = 123
    bad_req = client.post(
        url,
        json=extra,
        headers={
            "Idempotency-Key": "30000000-0000-4000-8000-000000000099",
            "X-Actor-ID": actor_id,
        },
    )
    assert bad_req.status_code == 422
    err_422 = ErrorContract.model_validate(bad_req.json())
    assert err_422.code == "VALIDATION_ERROR"
    assert err_422.field == "properti_asing"
    assert calls["count"] == 1


def test_idempotency_is_isolated_per_business_and_actor():
    client, calls, _ = _build_idempotent_test_client()
    shared_key = "30000000-0000-4000-8000-000000000002"

    # Warung Nasi (pemilik)
    r_warung_owner = client.post(
        f"/v1/__test__/businesses/{WARUNG_FIXTURE['business']['business_id']}/profiles",
        json=WARUNG_FIXTURE["client_requests"]["profile_input"],
        headers={
            "Idempotency-Key": shared_key,
            "X-Actor-ID": WARUNG_FIXTURE["actors"]["pemilik"],
        },
    )
    # Warung Nasi (pencatat) dengan kunci sama -> tidak bentrok
    r_warung_recorder = client.post(
        f"/v1/__test__/businesses/{WARUNG_FIXTURE['business']['business_id']}/profiles",
        json=WARUNG_FIXTURE["client_requests"]["profile_input"],
        headers={
            "Idempotency-Key": shared_key,
            "X-Actor-ID": WARUNG_FIXTURE["actors"]["pencatat"],
        },
    )
    # Kedai Kopi (pemilik) dengan kunci sama -> tidak bentrok
    r_kopi_owner = client.post(
        f"/v1/__test__/businesses/{KOPI_FIXTURE['business']['business_id']}/profiles",
        json=KOPI_FIXTURE["client_requests"]["profile_input"],
        headers={
            "Idempotency-Key": shared_key,
            "X-Actor-ID": KOPI_FIXTURE["actors"]["pemilik"],
        },
    )

    assert r_warung_owner.status_code == 201
    assert r_warung_recorder.status_code == 201
    assert r_kopi_owner.status_code == 201
    assert calls["count"] == 3
    assert r_warung_owner.json()["save_seq"] == 1
    assert r_warung_recorder.json()["save_seq"] == 2
    assert r_kopi_owner.json()["save_seq"] == 3
    assert r_kopi_owner.json()["opening_cash"] == 2_500_000


def test_missing_or_invalid_idempotency_key_returns_422():
    client, calls, _ = _build_idempotent_test_client()
    business_id = WARUNG_FIXTURE["business"]["business_id"]
    url = f"/v1/__test__/businesses/{business_id}/profiles"
    payload = WARUNG_FIXTURE["client_requests"]["profile_input"]

    missing = client.post(
        url,
        json=payload,
        headers={"X-Actor-ID": WARUNG_FIXTURE["actors"]["pemilik"]},
    )
    assert missing.status_code == 422
    assert ErrorContract.model_validate(missing.json()).field == "Idempotency-Key"

    invalid = client.post(
        url,
        json=payload,
        headers={
            "Idempotency-Key": "bukan-uuid",
            "X-Actor-ID": WARUNG_FIXTURE["actors"]["pemilik"],
        },
    )
    assert invalid.status_code == 422
    assert ErrorContract.model_validate(invalid.json()).field == "Idempotency-Key"
    assert calls["count"] == 0


def test_in_progress_request_returns_409_and_failure_rolls_back_claim():
    store = InMemoryIdempotencyStore()
    scope = IdempotencyScope(
        business_id=UUID(WARUNG_FIXTURE["business"]["business_id"]),
        actor_id=UUID(WARUNG_FIXTURE["actors"]["pemilik"]),
        operation="createProfile",
        key=UUID("30000000-0000-4000-8000-000000000003"),
    )
    fp = build_request_fingerprint("POST", "/v1/profiles", {"opening_cash": 1000})

    entered = threading.Event()
    release = threading.Event()
    conflict_seen: list[BaseException] = []

    def _slow_action():
        entered.set()
        release.wait(timeout=2)
        return 201, {"ok": True}

    t1 = threading.Thread(target=lambda: store.execute(scope, fp, _slow_action))
    t1.start()
    assert entered.wait(timeout=2)

    try:
        store.execute(scope, fp, lambda: (201, {"ok": True}))
    except IdempotencyInProgressError as exc:
        conflict_seen.append(exc)
    finally:
        release.set()
        t1.join(timeout=2)

    assert len(conflict_seen) == 1
    assert conflict_seen[0].status_code == 409

    # Kegagalan aksi harus melepas klaim agar percobaan ulang bisa berjalan
    fail_scope = IdempotencyScope(
        business_id=scope.business_id,
        actor_id=scope.actor_id,
        operation="createProfile",
        key=UUID("30000000-0000-4000-8000-000000000004"),
    )

    def _boom():
        raise RuntimeError("gagal sementara")

    with pytest.raises(RuntimeError, match="gagal sementara"):
        store.execute(fail_scope, fp, _boom)

    retry = store.execute(fail_scope, fp, lambda: (201, {"ok": True}))
    assert retry.status_code == 201
    assert retry.replayed is False
    assert retry.body == {"ok": True}

    # Sidik berbeda melempar IdempotencyConflictError
    with pytest.raises(IdempotencyConflictError):
        store.execute(scope, build_request_fingerprint("POST", "/v1/profiles", {"opening_cash": 2000}), lambda: (201, {}))
