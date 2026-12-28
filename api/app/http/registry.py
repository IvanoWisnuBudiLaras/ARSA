"""Registri modul FastAPI dengan penolakan nama modul ganda."""

from __future__ import annotations

from dataclasses import dataclass
import re
from weakref import WeakKeyDictionary

from fastapi import APIRouter, FastAPI

from app.http.contracts import API_VERSION

_NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_-]{0,63}$")
_VERSION_PATTERN = re.compile(r"^v[1-9][0-9]*$")


class ModuleRegistrationError(ValueError):
    """Dilempar saat definisi atau pendaftaran modul tidak valid atau ganda."""


@dataclass(frozen=True)
class ModuleSpec:
    name: str
    router: APIRouter
    prefix: str = ""
    version: str = API_VERSION


class ModuleRegistry:
    """Menyimpan modul domain/HTTP secara unik dan memasangnya ke FastAPI."""

    def __init__(self) -> None:
        self._modules: dict[str, ModuleSpec] = {}
        self._mounted_by_app: WeakKeyDictionary[FastAPI, set[str]] = WeakKeyDictionary()

    def register(
        self,
        name: str,
        router: APIRouter,
        *,
        prefix: str = "",
        version: str = API_VERSION,
    ) -> ModuleSpec:
        normalized_name = name.strip().lower()
        if not _NAME_PATTERN.fullmatch(normalized_name):
            raise ModuleRegistrationError(
                f"Nama modul '{name}' tidak valid. Gunakan huruf kecil, angka, '-' atau '_'."
            )
        if normalized_name in self._modules:
            raise ModuleRegistrationError(
                f"Modul '{normalized_name}' sudah terdaftar. Nama modul ganda ditolak."
            )
        if not isinstance(router, APIRouter):
            raise ModuleRegistrationError(
                f"Router untuk modul '{normalized_name}' harus berupa APIRouter."
            )
        if not _VERSION_PATTERN.fullmatch(version):
            raise ModuleRegistrationError(
                f"Versi API '{version}' pada modul '{normalized_name}' tidak valid."
            )
        if prefix and (not prefix.startswith("/") or prefix.endswith("/")):
            raise ModuleRegistrationError(
                f"Prefix '{prefix}' pada modul '{normalized_name}' harus diawali '/' dan tanpa '/' di akhir."
            )

        spec = ModuleSpec(
            name=normalized_name,
            router=router,
            prefix=prefix,
            version=version,
        )
        self._modules[normalized_name] = spec
        return spec

    def get(self, name: str) -> ModuleSpec | None:
        return self._modules.get(name.strip().lower())

    def names(self) -> tuple[str, ...]:
        return tuple(self._modules.keys())

    def modules(self) -> tuple[ModuleSpec, ...]:
        return tuple(self._modules.values())

    def mount(self, app: FastAPI) -> None:
        mounted = self._mounted_by_app.setdefault(app, set())
        for spec in self._modules.values():
            if spec.name in mounted:
                continue
            app.include_router(spec.router, prefix=f"/{spec.version}{spec.prefix}")
            mounted.add(spec.name)
