"""Uji kontrak JSON berversi dengan fixture Warung Nasi dan Kedai Kopi."""

from copy import deepcopy
import json
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter
from fastapi.testclient import TestClient
from pydantic import ValidationError
import pytest
import yaml

from app.config import Settings
from app.domain.finance import MAX_SAFE_IDR, calculate_cash_flow
from app.http.contracts import (
    API_PREFIX,
    BusinessContract,
    CONTRACT_VERSION,
    DecisionContract,
    DecisionInputContract,
    ErrorContract,
    HealthReadyContract,
    ObservationContract,
    OptionContract,
    OutcomeContract,
    OutcomeInputContract,
    PlanContract,
    PlanInputContract,
    ProfileContract,
    ProfileInputContract,
    RiskContract,
    RiskInputContract,
    SimulationContract,
    SimulationInputContract,
)
from app.http.registry import ModuleRegistry
from app.main import create_app

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "tests" / "contracts" / "fixtures"
OPENAPI_SPEC = yaml.safe_load(
    (Path(__file__).resolve().parents[2] / "docs" / "api" / "openapi.yaml").read_text(encoding="utf-8")
)
WARUNG_FIXTURE = json.loads((FIXTURES_DIR / "warung_nasi.json").read_text(encoding="utf-8"))
KOPI_FIXTURE = json.loads((FIXTURES_DIR / "kedai_kopi.json").read_text(encoding="utf-8"))
VALID_TEST_ENV = {
    "ARSA_ENV": "test",
    "ARSA_DATABASE_URL": "sqlite:///:memory:",
    "ARSA_ALLOWED_ORIGINS": "http://127.0.0.1:3000",
}


@pytest.mark.parametrize(
    "fixture",
    [WARUNG_FIXTURE, KOPI_FIXTURE],
    ids=["warung-nasi", "kedai-kopi"],
)
def test_client_and_api_contracts_validate_separate_fixtures(fixture: dict):
    assert CONTRACT_VERSION == "0.4.0"
    assert API_PREFIX == "/v1"

    business = BusinessContract.model_validate(fixture["business"])
    assert business.name == f"{fixture['fixture_name']} Sintetis"

    req = fixture["client_requests"]
    res = fixture["api_responses"]

    profile_in = ProfileInputContract.model_validate(req["profile_input"])
    risk_in = RiskInputContract.model_validate(req["risk_input"])
    sim_in = SimulationInputContract.model_validate(req["simulation_input"])
    plan_in = PlanInputContract.model_validate(req["plan_input"])
    decision_in = DecisionInputContract.model_validate(req["decision_input"])
    outcome_in = OutcomeInputContract.model_validate(req["outcome_input"])

    profile = ProfileContract.model_validate(res["profile"])
    risk = RiskContract.model_validate(res["risk"])
    simulation = SimulationContract.model_validate(res["simulation"])
    plan = PlanContract.model_validate(res["plan"])
    decision = DecisionContract.model_validate(res["decision"])
    outcome = OutcomeContract.model_validate(res["outcome"])

    # Pastikan hasil serialisasi JSON tetap UTC ISO 8601 berakhiran Z
    # Properti null wajib ada di output (misalnya valid_until: null)
    risk_json = risk.model_dump(mode="json")
    assert risk_json["evidence"][0]["observed_at"].endswith("Z")
    assert "valid_until" in risk_json["evidence"][0]
    plan_json = plan.model_dump(mode="json")
    assert plan_json["expires_at"].endswith("Z")

    # Cocokkan konsistensi masukan dan respons untuk tiap objek
    assert profile.data == profile_in
    assert risk.profile_id == profile.profile_id
    assert risk_in.observations[0].unit_cost >= 0
    assert simulation.risk_id == risk.risk_id
    assert len(sim_in.options) == len(simulation.options)
    assert plan.data == plan_in
    assert decision.revision == decision_in.revision
    assert outcome.data == outcome_in


def test_fixtures_are_isolated_and_match_warung_cash_flow():
    assert WARUNG_FIXTURE["business"]["business_id"] != KOPI_FIXTURE["business"]["business_id"]
    assert WARUNG_FIXTURE["actors"]["pemilik"] != KOPI_FIXTURE["actors"]["pemilik"]

    profile = WARUNG_FIXTURE["api_responses"]["profile"]
    data = profile["data"]
    result = calculate_cash_flow(
        opening_cash=data["opening_cash"],
        reserve_limit=data["reserve"],
        volume=data["products"][0]["units_sold"],
        sell_price=data["products"][0]["unit_price"],
        ingredient_cost_per_unit=data["ingredients"][0]["unit_cost"],
        fixed_cost=data["fixed_cost"],
    )
    assert result.closing_cash == profile["baseline_cash"] == 1_300_000


def test_unknown_property_returns_422_via_http():
    registry = ModuleRegistry()
    router = APIRouter()

    @router.post("/profiles", status_code=201)
    def _echo_profile(payload: ProfileInputContract):
        return payload.model_dump(mode="json", exclude_none=True)

    registry.register("test-contracts", router, prefix="/__test__")
    client = TestClient(create_app(Settings.from_env(VALID_TEST_ENV), registry=registry))

    payload = deepcopy(WARUNG_FIXTURE["client_requests"]["profile_input"])
    payload["kolom_asing"] = "tidak-dikenal"

    response = client.post("/v1/__test__/profiles", json=payload)
    assert response.status_code == 422
    err = ErrorContract.model_validate(response.json())
    assert err.code == "VALIDATION_ERROR"
    assert err.field == "kolom_asing"
    UUID(str(err.request_id))


def test_ready_response_schema_keeps_ready_property():
    """Skema respons /v1/health/ready tetap memuat properti ready yang wajib."""
    client = TestClient(create_app(Settings.from_env(VALID_TEST_ENV)))
    schema = client.app.openapi()["components"]["schemas"]["HealthReadyContract"]
    assert schema["properties"]["ready"]["type"] == "boolean"
    assert "ready" in schema["required"]


def test_negative_extra_fields_idr_utc_and_conditional_rules():
    # Properti asing ditolak pada model
    bad_health = {"ready": True, "extra": 1}
    with pytest.raises(ValidationError):
        HealthReadyContract.model_validate(bad_health)

    # Non-UTC atau naive datetime ditolak
    base_obs = deepcopy(WARUNG_FIXTURE["client_requests"]["risk_input"]["observations"][0])
    for bad_dt in ("2026-12-07T08:00:00", "2026-12-07T08:00:00+07:00"):
        obs = deepcopy(base_obs)
        obs["observed_at"] = bad_dt
        with pytest.raises(ValidationError):
            ObservationContract.model_validate(obs)

    # IDR harus strict integer dalam batas aman JS
    base_profile = deepcopy(WARUNG_FIXTURE["client_requests"]["profile_input"])
    for bad_cash in (True, 1000.5, "1000000", MAX_SAFE_IDR + 1):
        prof = deepcopy(base_profile)
        prof["opening_cash"] = bad_cash
        with pytest.raises(ValidationError):
            ProfileInputContract.model_validate(prof)

    # Mode confirm mewajibkan semua kolom hitung
    incomplete_confirm = {
        "period_start": "2026-12-07",
        "branch_id": base_profile["branch_id"],
        "mode": "confirm",
    }
    with pytest.raises(ValidationError):
        ProfileInputContract.model_validate(incomplete_confirm)

    # Mode draft menerima kolom kosong sebagian
    draft = {
        "period_start": "2026-12-07",
        "branch_id": base_profile["branch_id"],
        "mode": "draft",
    }
    assert ProfileInputContract.model_validate(draft).mode == "draft"

    # Rasio pecahan harus string desimal positif
    for bad_qty in ("0", "0.0", "-1", "1.", "abc"):
        prof = deepcopy(base_profile)
        prof["recipes"][0]["quantity_per_unit"] = bad_qty
        with pytest.raises(ValidationError):
            ProfileInputContract.model_validate(prof)

    # purchase_mode fixed_quantity wajib punya purchases; follow_sales dilarang punya purchases
    base_opt = deepcopy(WARUNG_FIXTURE["client_requests"]["simulation_input"]["options"][0])
    with pytest.raises(ValidationError):
        OptionContract.model_validate({**base_opt, "purchase_mode": "fixed_quantity"})
    with pytest.raises(ValidationError):
        OptionContract.model_validate(
            {
                **base_opt,
                "purchase_mode": "follow_sales",
                "purchases": [
                    {
                        "ingredient_id": "10000000-0000-4000-8000-000000000004",
                        "quantity": 10,
                    }
                ],
            }
        )

    # Outcome: executed+confirmed wajib actual_cash; selain itu allow_memory wajib false
    base_outcome = deepcopy(WARUNG_FIXTURE["client_requests"]["outcome_input"])
    no_actual = {k: v for k, v in base_outcome.items() if k != "actual_cash"}
    with pytest.raises(ValidationError):
        OutcomeInputContract.model_validate(no_actual)
    with pytest.raises(ValidationError):
        OutcomeInputContract.model_validate(
            {
                "decision_id": base_outcome["decision_id"],
                "period_start": "2026-12-07",
                "executed": False,
                "confirmed": False,
                "allow_memory": True,
            }
        )


def test_draft_profile_rejects_int_date_and_explicit_null_via_http():
    registry = ModuleRegistry()
    router = APIRouter()

    @router.post("/profiles", status_code=200)
    def _echo_draft(payload: ProfileInputContract):
        return payload.model_dump(mode="json", exclude_none=True)

    registry.register("test-draft-validation", router, prefix="/__test__")
    client = TestClient(create_app(Settings.from_env(VALID_TEST_ENV), registry=registry))
    branch_id = WARUNG_FIXTURE["business"]["branches"][0]["branch_id"]

    # period_start berbentuk integer (0 -> 1970-01-01) wajib ditolak 422
    res_int_date = client.post(
        "/v1/__test__/profiles",
        json={"period_start": 0, "branch_id": branch_id, "mode": "draft"},
    )
    assert res_int_date.status_code == 422
    assert ErrorContract.model_validate(res_int_date.json()).code == "VALIDATION_ERROR"

    # opening_cash: null eksplisit wajib ditolak 422
    res_null_cash = client.post(
        "/v1/__test__/profiles",
        json={
            "period_start": "2026-12-07",
            "branch_id": branch_id,
            "opening_cash": None,
            "mode": "draft",
        },
    )
    assert res_null_cash.status_code == 422
    assert ErrorContract.model_validate(res_null_cash.json()).code == "VALIDATION_ERROR"

    # Kontrol positif: draf tanpa opening_cash
    res_omitted = client.post(
        "/v1/__test__/profiles",
        json={"period_start": "2026-12-07", "branch_id": branch_id, "mode": "draft"},
    )
    assert res_omitted.status_code == 200
    assert "opening_cash" not in res_omitted.json()

    # Kontrol positif: draf dengan opening_cash nol
    res_zero = client.post(
        "/v1/__test__/profiles",
        json={
            "period_start": "2026-12-07",
            "branch_id": branch_id,
            "opening_cash": 0,
            "mode": "draft",
        },
    )
    assert res_zero.status_code == 200
    assert res_zero.json()["opening_cash"] == 0


@pytest.mark.parametrize(
    "field,value,status",
    [
        ("valid_until", "20261207", 422),
        ("valid_until", "2026-W50-1", 422),
        ("valid_until", "2026-02-29", 422),
        ("valid_until", "2028-02-29", 200),
        ("valid_until", None, 200),
        ("observed_at", 0, 422),
        ("observed_at", "0", 422),
        ("observed_at", "2026-12-07T01:00:00+07:00", 422),
        ("observed_at", "2026-12-07T01:00:00Z", 200),
        ("observed_at", "2026-12-07T01:00:00.123+00:00", 200),
    ],
)
def test_observation_iso_format_via_http(field, value, status):
    app = create_app(Settings.from_env(VALID_TEST_ENV))

    @app.post("/__test__/observations")
    def echo(payload: ObservationContract):
        return payload

    observation = WARUNG_FIXTURE["client_requests"]["risk_input"]["observations"][0]
    with TestClient(app) as client:
        response = client.post("/__test__/observations", json={**observation, field: value})
    assert response.status_code == status
    if status == 422:
        error = ErrorContract.model_validate(response.json())
        assert error.code == "VALIDATION_ERROR"
        assert error.field == field


def test_service_only_business_can_be_confirmed():
    """Bisnis layanan (kind=layanan, tanpa bahan/suppliers) dapat dikonfirmasi."""
    service_profile = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        "products": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "name": "Jasa Konsultasi",
                "kind": "layanan",
                "unit_price": 500000,
                "units_sold": 10,
            }
        ],
        # ingredients, recipes, suppliers boleh kosong untuk layanan
    }
    profile = ProfileInputContract.model_validate(service_profile)
    assert profile.mode == "confirm"
    assert profile.ingredients is None
    assert profile.recipes is None
    assert profile.suppliers is None


def test_produk_food_requires_recipes_in_confirm_mode():
    """Produk makanan (kind=produk) tanpa resep ditolak saat confirm."""
    food_profile = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        "products": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "name": "Nasi Bungkus",
                "kind": "produk",
                "unit_price": 25000,
                "units_sold": 100,
            }
        ],
        # ingredients, recipes, suppliers tidak dikirim - produk butuh resep
    }
    with pytest.raises(ValidationError) as exc:
        ProfileInputContract.model_validate(food_profile)
    assert "tidak memiliki resep" in str(exc.value)


def test_mixed_produk_and_layanan_validates_each():
    """Profil campuran: produk butuh resep, layanan tidak."""
    mixed_profile = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        "products": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "name": "Nasi Bungkus",
                "kind": "produk",
                "unit_price": 25000,
                "units_sold": 100,
            },
            {
                "product_id": "10000000-0000-4000-8000-000000000002",
                "name": "Jasa Jahit",
                "kind": "layanan",
                "unit_price": 150000,
                "units_sold": 5,
            },
        ],
        "ingredients": [
            {
                "ingredient_id": "10000000-0000-4000-8000-000000000003",
                "name": "Beras",
                "unit": "kg",
                "unit_cost": 12000,
            }
        ],
        "recipes": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "ingredient_id": "10000000-0000-4000-8000-000000000003",
                "quantity_per_unit": "0.1",
            }
        ],
    }
    profile = ProfileInputContract.model_validate(mixed_profile)
    assert profile.mode == "confirm"
    assert len(profile.products) == 2


def test_recipe_product_id_must_exist_in_products():
    """Resep dengan product_id yang tidak ada di products ditolak."""
    bad_profile = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        "products": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "name": "Nasi Bungkus",
                "kind": "produk",
                "unit_price": 25000,
                "units_sold": 100,
            }
        ],
        "ingredients": [
            {
                "ingredient_id": "10000000-0000-4000-8000-000000000003",
                "name": "Beras",
                "unit": "kg",
                "unit_cost": 12000,
            }
        ],
        "recipes": [
            {
                "product_id": "10000000-0000-4000-8000-000000000099",  # tidak ada di products
                "ingredient_id": "10000000-0000-4000-8000-000000000003",
                "quantity_per_unit": "0.1",
            }
        ],
    }
    with pytest.raises(ValidationError) as exc:
        ProfileInputContract.model_validate(bad_profile)
    assert "tidak ada di daftar produk" in str(exc.value)


def test_recipe_ingredient_id_must_exist_in_ingredients():
    """Resep dengan ingredient_id yang tidak ada di ingredients ditolak."""
    bad_profile = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        "products": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "name": "Nasi Bungkus",
                "kind": "produk",
                "unit_price": 25000,
                "units_sold": 100,
            }
        ],
        "ingredients": [
            {
                "ingredient_id": "10000000-0000-4000-8000-000000000003",
                "name": "Beras",
                "unit": "kg",
                "unit_cost": 12000,
            }
        ],
        "recipes": [
            {
                "product_id": "10000000-0000-4000-8000-000000000001",
                "ingredient_id": "10000000-0000-4000-8000-000000000099",  # tidak ada di ingredients
                "quantity_per_unit": "0.1",
            }
        ],
    }
    with pytest.raises(ValidationError) as exc:
        ProfileInputContract.model_validate(bad_profile)
    assert "tidak ada di daftar bahan" in str(exc.value)


def test_products_required_in_confirm_mode():
    """Mode confirm wajib memiliki products."""
    incomplete_confirm = {
        "period_start": "2026-12-07",
        "branch_id": "10000000-0000-4000-8000-000000000005",
        "mode": "confirm",
        "opening_cash": 1000000,
        "reserve": 500000,
        "fixed_cost": 200000,
        # products wajib ada
    }
    with pytest.raises(ValidationError):
        ProfileInputContract.model_validate(incomplete_confirm)


def test_valid_until_null_serialization_preserved():
    """Valid_until: null wajib ada di output JSON; field opsional yang tidak di-set dihilangkan."""
    observation = ObservationContract(
        ingredient_id=UUID("10000000-0000-4000-8000-000000000001"),
        source="Test",
        observed_at=datetime(2026, 12, 22, 10, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=10000,
        region="Jakarta",
    )
    # exclude_unset=True: field yang tidak diberikan di konstruktor dihilangkan
    # valid_until None diberikan eksplisit -> tetap ada
    # supplier_id tidak di-set -> dihilangkan
    # source_url tidak di-set -> dihilangkan
    obs_json = observation.model_dump(mode="json", exclude_unset=True)
    assert "valid_until" in obs_json
    assert obs_json["valid_until"] is None
    assert "supplier_id" not in obs_json
    assert "source_url" not in obs_json


def test_observation_explicit_supplier_id_none_rejected():
    """Eksplisit supplier_id: null ditolak (hanya valid_until boleh null)."""
    with pytest.raises(ValidationError) as exc:
        ObservationContract(
            ingredient_id=UUID("10000000-0000-4000-8000-000000000001"),
            supplier_id=None,  # eksplisit null
            source="Test",
            observed_at=datetime(2026, 12, 22, 10, 0, 0, tzinfo=timezone.utc),
            valid_until=None,
            unit="pcs",
            unit_cost=10000,
            region="Jakarta",
        )
    assert "supplier_id" in str(exc.value)


def test_observation_explicit_source_url_none_rejected():
    """Eksplisit source_url: null ditolak (hanya valid_until boleh null)."""
    with pytest.raises(ValidationError) as exc:
        ObservationContract(
            ingredient_id=UUID("10000000-0000-4000-8000-000000000001"),
            source="Test",
            observed_at=datetime(2026, 12, 22, 10, 0, 0, tzinfo=timezone.utc),
            valid_until=None,
            unit="pcs",
            unit_cost=10000,
            region="Jakarta",
            source_url=None,  # eksplisit null
        )
    assert "source_url" in str(exc.value)


def test_observation_round_trip_serialization():
    """Round‑trip: observation tanpa supplier_id/source_url serialisasi tidak mengandung null, lalu dapat divalidasi kembali."""
    obs = ObservationContract(
        ingredient_id=UUID("20000000-0000-4000-8000-000000000002"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 11, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=15000,
        region="Bandung",
    )
    # default dump should omit None fields except valid_until
    json_data = obs.model_dump(mode="json")
    assert "supplier_id" not in json_data
    assert "source_url" not in json_data
    assert "valid_until" in json_data and json_data["valid_until"] is None
    # re‑validate round‑trip
    restored = ObservationContract.model_validate(json_data)
    assert restored == obs


def test_risk_round_trip_serialization():
    """Round‑trip: risk dengan impact=None dan evidence yang mengandung observation tanpa optional nulls."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    risk = RiskContract(
        risk_id=UUID("40000000-0000-4000-8000-000000000004"),
        profile_id=UUID("50000000-0000-4000-8000-000000000005"),
        version=1,
        confidence="low",
        urgency="stable",
        exposed_products=[],
        evidence=[obs],
        # impact dibiarkan default None (tidak di-set)
    )
    json_data = risk.model_dump(mode="json")
    # impact and observation optional nulls omitted
    assert "impact" not in json_data
    ev = json_data["evidence"][0]
    assert "supplier_id" not in ev
    assert "source_url" not in ev
    assert "valid_until" in ev and ev["valid_until"] is None
    # re‑validate
    restored = RiskContract.model_validate(json_data)
    assert restored == risk


def test_exclude_none_keeps_required_nullable_fields():
    """exclude_none=True membuang null opsional, tetapi valid_until wajib null tetap ada dan round-trip tetap lulus."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    obs_json = obs.model_dump(mode="json", exclude_none=True)
    assert "supplier_id" not in obs_json and "source_url" not in obs_json
    assert obs_json["valid_until"] is None
    assert ObservationContract.model_validate(obs_json) == obs

    risk = RiskContract(
        risk_id=UUID("40000000-0000-4000-8000-000000000004"),
        profile_id=UUID("50000000-0000-4000-8000-000000000005"),
        version=1,
        confidence="low",
        urgency="stable",
        exposed_products=[],
        evidence=[obs],
    )
    risk_json = risk.model_dump(mode="json", exclude_none=True)
    assert "impact" not in risk_json
    assert risk_json["evidence"][0]["valid_until"] is None
    assert RiskContract.model_validate(risk_json) == risk


def test_explicit_exclude_still_drops_allowed_null_field():
    """exclude={'valid_until'} eksplisit tetap membuang field walau boleh null."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    obs_json = obs.model_dump(mode="json", exclude={"valid_until"})
    assert "valid_until" not in obs_json


@pytest.mark.parametrize(
    "kwargs, expected",
    [
        pytest.param(
            {},
            {
                "ingredient_id": "30000000-0000-4000-8000-000000000003",
                "source": "Demo",
                "observed_at": "2026-12-22T12:00:00Z",
                "unit": "pcs",
                "unit_cost": 20000,
                "region": "Surabaya",
                "valid_until": None,
            },
            id="tanpa-filter",
        ),
        pytest.param({"include": set()}, {}, id="include-set-kosong"),
        pytest.param({"include": {}}, {}, id="include-dict-kosong"),
        pytest.param({"include": {"source"}}, {"source": "Demo"}, id="include-source"),
        pytest.param(
            {"include": {"valid_until"}},
            {"valid_until": None},
            id="include-valid-until",
        ),
        pytest.param({"exclude": {"__all__"}}, {}, id="exclude-wildcard-set"),
        pytest.param({"exclude": {"__all__": True}}, {}, id="exclude-wildcard-mapping"),
        pytest.param(
            {"exclude": {"__all__": {}}},
            {
                "ingredient_id": "30000000-0000-4000-8000-000000000003",
                "source": "Demo",
                "observed_at": "2026-12-22T12:00:00Z",
                "unit": "pcs",
                "unit_cost": 20000,
                "region": "Surabaya",
                "valid_until": None,
            },
            id="exclude-wildcard-kosong-mempertahankan-semua",
        ),
        pytest.param(
            {"exclude": {"__all__": False}},
            {
                "ingredient_id": "30000000-0000-4000-8000-000000000003",
                "source": "Demo",
                "observed_at": "2026-12-22T12:00:00Z",
                "unit": "pcs",
                "unit_cost": 20000,
                "region": "Surabaya",
                "valid_until": None,
            },
            id="exclude-wildcard-False-mempertahankan-semua",
        ),
    ],
)
def test_nullable_field_respects_empty_filters_and_wildcard_exclude(kwargs, expected):
    """include kosong berarti tidak ada field yang dipilih; wildcard __all__
    penuh (set atau True) mengecualikan semua field; wildcard kosong/False
    tidak mengecualikan apa pun. Tanpa filter, valid_until wajib null tetap ada."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    assert json.loads(obs.model_dump_json(exclude_none=True, **kwargs)) == expected


@pytest.mark.parametrize("exclude_none", [False, True])
@pytest.mark.parametrize("key", ["valid_until", "__all__"])
@pytest.mark.parametrize("selector", [{}, set(), False, True])
def test_nullable_field_exclusion_matrix(exclude_none, key, selector):
    """Filter anak kosong tidak mengecualikan field wajib yang bernilai null."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    dumped = obs.model_dump_json(exclude_none=exclude_none, exclude={key: selector})
    if selector is True:
        assert "valid_until" not in json.loads(dumped)
    else:
        assert ObservationContract.model_validate_json(dumped) == obs


@pytest.mark.parametrize("include", [{"__all__"}, {"__all__": True}])
def test_include_all_wildcard_round_trips_valid_until(include):
    """include={'__all__'} dan {'__all__': True} wajib mempertahankan valid_until=None."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    dumped = obs.model_dump_json(exclude_none=True, include=include)
    assert "valid_until" in json.loads(dumped)
    assert ObservationContract.model_validate_json(dumped) == obs

    excluded = json.loads(
        obs.model_dump_json(exclude_none=True, include=include, exclude={"valid_until"})
    )
    assert "valid_until" not in excluded


def _assert_matches_openapi_schema(value: dict, schema: dict) -> None:
    """Cek hasil serialisasi terhadap skema OpenAPI (tanpa dependensi jsonschema).

    Memeriksa aturan yang relevan dengan kontrak ini: required, additionalProperties,
    enum, minItems pada array, dan format uuid/date-time (string saja).
    """
    for req in schema.get("required", []):
        assert req in value, f"properti required '{req}' hilang"
    props = schema.get("properties", {})
    if schema.get("additionalProperties") is False:
        extras = set(value) - set(props)
        assert not extras, f"properti di luar skema: {sorted(extras)}"
    for key, item in value.items():
        sub = props.get(key)
        if sub is None:
            continue
        if item is None:
            # Nilai null hanya sah jika skema OpenAPI mengizinkan tipe null;
            # kalau skema berubah dari ["string","null"] jadi "string", tes gagal di sini.
            types = sub.get("type")
            allows_null = "null" in (types if isinstance(types, list) else [types])
            assert allows_null, f"'{key}' bernilai null tetapi skema tidak mengizinkan null"
            continue
        if "enum" in sub:
            assert item in sub["enum"], f"'{key}'={item!r} tidak ada di enum {sub['enum']}"
        if "minItems" in sub:
            assert isinstance(item, list) and len(item) >= sub["minItems"], f"'{key}' kurang dari minItems {sub['minItems']}"
        fmt = sub.get("format")
        if fmt in {"uuid", "date-time"}:
            assert isinstance(item, str), f"'{key}' harus string berformat {fmt}, dapat {item!r}"


def test_observation_json_matches_openapi_schema():
    """Observation hasil serialisasi (default dump) harus lolos skema OpenAPI Observation."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    _assert_matches_openapi_schema(obs.model_dump(mode="json"), OPENAPI_SPEC["components"]["schemas"]["Observation"])


def test_risk_json_matches_openapi_schema():
    """Risk hasil serialisasi (default dump) harus lolos skema OpenAPI Risk, termasuk evidence-nya."""
    obs = ObservationContract(
        ingredient_id=UUID("30000000-0000-4000-8000-000000000003"),
        source="Demo",
        observed_at=datetime(2026, 12, 22, 12, 0, 0, tzinfo=timezone.utc),
        valid_until=None,
        unit="pcs",
        unit_cost=20000,
        region="Surabaya",
    )
    risk = RiskContract(
        risk_id=UUID("40000000-0000-4000-8000-000000000004"),
        profile_id=UUID("50000000-0000-4000-8000-000000000005"),
        version=1,
        confidence="low",
        urgency="stable",
        exposed_products=[],
        evidence=[obs],
    )
    json_data = risk.model_dump(mode="json")
    _assert_matches_openapi_schema(json_data, OPENAPI_SPEC["components"]["schemas"]["Risk"])
    for ev in json_data["evidence"]:
        _assert_matches_openapi_schema(ev, OPENAPI_SPEC["components"]["schemas"]["Observation"])
