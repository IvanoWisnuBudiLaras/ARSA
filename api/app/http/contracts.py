"""Kontrak JSON berversi ARSA sesuai docs/TSD.md dan docs/api/openapi.yaml.

Semua model menolak properti asing, memakai bilangan bulat aman untuk IDR,
dan mewajibkan stempel waktu UTC ISO 8601.
"""

from __future__ import annotations

import re
from datetime import date, datetime, timezone
from typing import Annotated, Any, ClassVar, Literal
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    PlainSerializer,
    model_serializer,
    model_validator,
)

from app.domain.finance import MAX_SAFE_IDR, MIN_SAFE_IDR

API_VERSION = "v1"
API_PREFIX = f"/{API_VERSION}"
CONTRACT_VERSION = "0.4.0"
POSITIVE_DECIMAL_PATTERN = r"^(?:[1-9][0-9]*(?:\.[0-9]+)?|0\.[0-9]*[1-9][0-9]*)$"


def _require_strict_int(value: Any) -> int:
    if type(value) is not int:
        raise ValueError("Nilai harus berupa bilangan bulat (int).")
    return value


def _require_strict_bool(value: Any) -> bool:
    if type(value) is not bool:
        raise ValueError("Nilai harus berupa boolean.")
    return value


def _require_iso_date(value: Any) -> date:
    if type(value) is date:
        return value
    if isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        try:
            return date.fromisoformat(value)
        except ValueError:
            raise ValueError("Tanggal harus berupa string ISO YYYY-MM-DD.") from None
    raise ValueError("Tanggal harus berupa string ISO YYYY-MM-DD.")


def _require_datetime_format(value: Any) -> str | datetime:
    if isinstance(value, datetime):
        return value
    if isinstance(value, str) and re.fullmatch(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}"
        r"(?:[.][0-9]+)?(?:[Zz]|[+-][0-9]{2}:[0-9]{2})",
        value,
    ):
        return value
    raise ValueError("Waktu harus berupa string tanggal dan waktu RFC 3339.")


def _require_utc_datetime(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("Waktu harus menyertakan zona waktu UTC.")
    if value.utcoffset() != timezone.utc.utcoffset(value):
        raise ValueError("Waktu harus berada pada zona waktu UTC.")
    return value.astimezone(timezone.utc)


def _format_utc_datetime(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


SafeIdr = Annotated[
    int,
    BeforeValidator(_require_strict_int),
    Field(ge=0, le=MAX_SAFE_IDR),
]
SignedSafeIdr = Annotated[
    int,
    BeforeValidator(_require_strict_int),
    Field(ge=MIN_SAFE_IDR, le=MAX_SAFE_IDR),
]
SafeInt = Annotated[
    int,
    BeforeValidator(_require_strict_int),
    Field(ge=0, le=MAX_SAFE_IDR),
]
PositiveSafeInt = Annotated[
    int,
    BeforeValidator(_require_strict_int),
    Field(ge=1, le=MAX_SAFE_IDR),
]
StrictBool = Annotated[bool, BeforeValidator(_require_strict_bool)]
IsoDate = Annotated[date, BeforeValidator(_require_iso_date)]
NonEmptyStr = Annotated[str, Field(min_length=1, max_length=2000)]
PositiveDecimalStr = Annotated[str, Field(pattern=POSITIVE_DECIMAL_PATTERN)]
UtcDateTime = Annotated[
    datetime,
    BeforeValidator(_require_datetime_format),
    AfterValidator(_require_utc_datetime),
    PlainSerializer(_format_utc_datetime, return_type=str, when_used="json"),
]


class StrictContractModel(BaseModel):
    """Basis kontrak JSON yang menolak properti asing dan null eksplisit yang dilarang OpenAPI."""

    model_config = ConfigDict(extra="forbid")
    allow_null_fields: ClassVar[frozenset[str]] = frozenset()

    @model_validator(mode="before")
    @classmethod
    def _reject_disallowed_nulls(cls, data: Any) -> Any:
        if isinstance(data, dict):
            for key, value in data.items():
                if value is None and key not in cls.allow_null_fields:
                    raise ValueError(
                        f"Kolom '{key}' tidak boleh bernilai null. Hapus kolom jika opsional."
                    )
        return data

    @model_serializer(mode="wrap")
    def _omit_forbidden_nulls(self, handler: Any, info: Any):
        # Output harus bisa divalidasi ulang: buang null di luar allow_null_fields.
        # Tanpa anotasi tipe return: Pydantic memakai tipe ini untuk skema JSON,
        # dan anotasi dict membuat properti model hilang dari skema respons FastAPI.
        # exclude kosong berarti tidak ada field yang dipilih; wildcard __all__ mengecualikan
        # semua field termasuk yang nullable. Nilai wildcard False/kosong sama dengan
        # wildcard Pydantic lain yang tidak mengecualikan apa pun.
        out = dict(handler(self))
        allow = type(self).allow_null_fields
        exclude = set(info.exclude or ())
        exclude_all = (
            (not isinstance(info.exclude, dict) and "__all__" in exclude)
            or (isinstance(info.exclude, dict) and info.exclude.get("__all__") is True)
        )
        include = info.include
        include_all = include is None or (
            "__all__" in include
            and (not isinstance(include, dict) or include["__all__"] is not False)
        )
        for key in allow:
            if (
                exclude_all
                or key in exclude
                or (not include_all and key not in include)
            ):
                continue
            if key not in out and getattr(self, key, None) is None:
                out[key] = None
        return {k: v for k, v in out.items() if v is not None or k in allow}


class ErrorContract(StrictContractModel):
    code: NonEmptyStr
    message: NonEmptyStr
    request_id: UUID
    field: NonEmptyStr | None = None


class HealthReadyContract(StrictContractModel):
    ready: StrictBool


class SessionContract(StrictContractModel):
    user_id: UUID
    expires_at: UtcDateTime
    csrf_token: NonEmptyStr


class BranchContract(StrictContractModel):
    branch_id: UUID
    name: NonEmptyStr


class BusinessContract(StrictContractModel):
    business_id: UUID
    name: NonEmptyStr
    timezone: NonEmptyStr
    role: Literal["owner", "manager", "recorder"]
    branches: list[BranchContract]


class BusinessCreateRequest(StrictContractModel):
    name: NonEmptyStr
    timezone: NonEmptyStr
    branch_name: NonEmptyStr


class ProductContract(StrictContractModel):
    product_id: UUID
    name: NonEmptyStr
    kind: Literal["produk", "layanan"]
    unit_price: SafeIdr
    units_sold: SafeInt


class IngredientContract(StrictContractModel):
    ingredient_id: UUID
    name: NonEmptyStr
    unit: NonEmptyStr
    unit_cost: SafeIdr
    supplier_id: UUID | None = None


class RecipeContract(StrictContractModel):
    product_id: UUID
    ingredient_id: UUID
    quantity_per_unit: PositiveDecimalStr


class SupplierContract(StrictContractModel):
    supplier_id: UUID
    name: NonEmptyStr
    region: NonEmptyStr


class ProfileInputContract(StrictContractModel):
    period_start: IsoDate
    branch_id: UUID
    opening_cash: SignedSafeIdr | None = None
    reserve: SafeIdr | None = None
    fixed_cost: SafeIdr | None = None
    products: list[ProductContract] | None = Field(default=None, min_length=1)
    ingredients: list[IngredientContract] | None = None
    recipes: list[RecipeContract] | None = None
    suppliers: list[SupplierContract] | None = None
    mode: Literal["draft", "confirm"]

    @model_validator(mode="after")
    def _validate_confirm_requirements(self) -> "ProfileInputContract":
        if self.mode == "confirm":
            required = (
                "opening_cash",
                "reserve",
                "fixed_cost",
                "products",
            )
            missing = [name for name in required if getattr(self, name) is None]
            if missing:
                raise ValueError(
                    f"Mode confirm mewajibkan kolom: {', '.join(missing)}."
                )

            # Validasi keanggotaan resep: product_id harus ada di products, ingredient_id harus ada di ingredients
            if self.recipes:
                product_ids = {p.product_id for p in self.products} if self.products else set()
                ingredient_ids = {i.ingredient_id for i in self.ingredients} if self.ingredients else set()
                for recipe in self.recipes:
                    if recipe.product_id not in product_ids:
                        raise ValueError(
                            f"Resep merujuk product_id {recipe.product_id} yang tidak ada di daftar produk."
                        )
                    if recipe.ingredient_id not in ingredient_ids:
                        raise ValueError(
                            f"Resep merujuk ingredient_id {recipe.ingredient_id} yang tidak ada di daftar bahan."
                        )

            # Validasi per produk: produk (kind='produk') wajib punya resep
            if self.products:
                produk_ids = {p.product_id for p in self.products if p.kind == "produk"}
                if produk_ids:
                    recipe_ids = set()
                    if self.recipes:
                        recipe_ids = {r.product_id for r in self.recipes}
                    missing_recipes = produk_ids - recipe_ids
                    if missing_recipes:
                        raise ValueError(
                            f"Produk berikut (kind=produk) tidak memiliki resep: {', '.join(str(pid) for pid in missing_recipes)}."
                        )
        return self


class ProfileRevisionContract(ProfileInputContract):
    base_version: PositiveSafeInt


class ProfileContract(StrictContractModel):
    profile_id: UUID
    version: PositiveSafeInt
    status: Literal["draft", "confirmed"]
    missing_fields: list[NonEmptyStr]
    data: ProfileInputContract
    baseline_cash: SignedSafeIdr | None = None


class ObservationContract(StrictContractModel):
    allow_null_fields: ClassVar[frozenset[str]] = frozenset({"valid_until"})

    ingredient_id: UUID
    supplier_id: UUID | None = None
    source: NonEmptyStr
    observed_at: UtcDateTime
    valid_until: IsoDate | None
    unit: NonEmptyStr
    unit_cost: SafeIdr
    region: NonEmptyStr
    source_url: NonEmptyStr | None = None


class RiskInputContract(StrictContractModel):
    profile_id: UUID
    version: PositiveSafeInt
    observations: list[ObservationContract] = Field(min_length=1)


class RiskContract(StrictContractModel):
    risk_id: UUID
    profile_id: UUID
    version: PositiveSafeInt
    confidence: Literal["low", "medium", "high"]
    urgency: Literal["critical", "watch", "stable", "unknown"]
    exposed_products: list[UUID]
    evidence: list[ObservationContract]
    impact: SignedSafeIdr | None = None


class PurchaseContract(StrictContractModel):
    ingredient_id: UUID
    quantity: SafeInt


class OptionContract(StrictContractModel):
    option_id: UUID
    product_id: UUID
    unit_price: SafeIdr
    units_sold: SafeInt
    purchase_mode: Literal["follow_sales", "fixed_quantity"]
    purchases: list[PurchaseContract] | None = Field(default=None, min_length=1)
    action_cost: SafeIdr

    @model_validator(mode="after")
    def _validate_purchase_mode(self) -> "OptionContract":
        if self.purchase_mode == "fixed_quantity" and self.purchases is None:
            raise ValueError("Mode fixed_quantity mewajibkan daftar purchases.")
        if self.purchase_mode == "follow_sales" and self.purchases is not None:
            raise ValueError("Mode follow_sales tidak menerima daftar purchases.")
        return self


class SimulationInputContract(StrictContractModel):
    risk_id: UUID
    version: PositiveSafeInt
    options: list[OptionContract] = Field(min_length=1)


class SimulationOptionResultContract(StrictContractModel):
    option_id: UUID
    closing_cash: SignedSafeIdr
    benefit: SignedSafeIdr
    reserve_gap: SignedSafeIdr


class SimulationContract(StrictContractModel):
    simulation_id: UUID
    risk_id: UUID
    version: PositiveSafeInt
    formula_version: NonEmptyStr
    baseline_cash: SignedSafeIdr
    shock_cash: SignedSafeIdr
    options: list[SimulationOptionResultContract] = Field(min_length=1)


class PlanConstraintsContract(StrictContractModel):
    reserve: SafeIdr
    budget: SafeIdr
    required_option_ids: list[UUID] = Field(min_length=1)


class PlanActionContract(StrictContractModel):
    description: NonEmptyStr
    cost: SafeIdr
    due_on: IsoDate


class PlanInputContract(StrictContractModel):
    simulation_id: UUID
    option_id: UUID
    goal: NonEmptyStr
    constraints: PlanConstraintsContract
    actions: list[PlanActionContract] = Field(min_length=1)
    review_date: IsoDate


class PlanRevisionContract(PlanInputContract):
    base_revision: PositiveSafeInt


class PlanContract(StrictContractModel):
    plan_id: UUID
    revision: PositiveSafeInt
    data: PlanInputContract
    parameter_hash: NonEmptyStr
    expires_at: UtcDateTime
    status: Literal["pending", "approved", "rejected", "expired", "superseded"]


class DecisionInputContract(StrictContractModel):
    revision: PositiveSafeInt
    choice: Literal["approve", "reject"]
    parameter_hash: NonEmptyStr


class DecisionContract(StrictContractModel):
    decision_id: UUID
    revision: PositiveSafeInt
    choice: Literal["approve", "reject"]
    execution: Literal["unreported", "not_applicable", "executed", "not_executed"]


class OutcomeInputContract(StrictContractModel):
    decision_id: UUID
    period_start: IsoDate
    executed: StrictBool
    confirmed: StrictBool
    actual_cash: SignedSafeIdr | None = None
    allow_memory: StrictBool

    @model_validator(mode="after")
    def _validate_outcome_rules(self) -> "OutcomeInputContract":
        if self.executed and self.confirmed:
            if self.actual_cash is None:
                raise ValueError(
                    "Kolom actual_cash wajib diisi jika pelaksanaan sudah dikonfirmasi."
                )
        elif self.allow_memory:
            raise ValueError(
                "Izin allow_memory hanya boleh aktif bila pelaksanaan sudah dikonfirmasi."
            )
        return self


class OutcomeContract(StrictContractModel):
    outcome_id: UUID
    revision: PositiveSafeInt
    data: OutcomeInputContract
    effective: StrictBool
    forecast_delta: SignedSafeIdr | None = None
    reserve_gap: SignedSafeIdr | None = None


class JobContract(StrictContractModel):
    job_id: UUID
    status: Literal[
        "queued",
        "running",
        "cancel_requested",
        "succeeded",
        "failed",
        "cancelled",
    ]
    result_id: UUID | None = None


class MessageContract(StrictContractModel):
    message_id: UUID
    role: Literal["user", "assistant"]
    text: NonEmptyStr
    created_at: UtcDateTime
    evidence_ids: list[UUID]
