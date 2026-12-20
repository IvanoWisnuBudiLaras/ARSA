"""Periksa contoh kontrak ARSA dari akar repo tanpa mengakses server."""

from pathlib import Path
import copy

import yaml
from openapi_spec_validator import validate
from jsonschema import Draft202012Validator, FormatChecker

if not __debug__:
    raise SystemExit("Jalankan tanpa optimasi Python agar semua pemeriksaan aktif.")

d = yaml.safe_load(Path("docs/api/openapi.yaml").read_text())
validate(d)
seen = set()
cases = {}
invalid = 0


def check(media, value, good=True):
    global invalid
    schema = dict(media["schema"], components=d["components"])
    errors = list(
        Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(value)
    )
    assert good == (not errors), [e.message for e in errors]
    if not good:
        invalid += 1


for path, methods in d["paths"].items():
    for method, op in methods.items():
        assert op["operationId"] not in seen
        seen.add(op["operationId"])
        if method == "post":
            assert {"$ref": "#/components/parameters/Key"} in op["parameters"]
        if op.get("security") != [] and method != "get":
            assert {"$ref": "#/components/parameters/Csrf"} in op["parameters"]
        if "requestBody" not in op:
            continue
        media = op["requestBody"]["content"]["application/json"]
        if "example" not in media:
            continue
        v = media["example"]
        check(media, v)
        check(media, {**v, "unexpected": True}, False)
        ok = op["responses"]["201"]["content"]["application/json"]
        check(ok, ok["example"])
        cases[op["operationId"]] = (v, ok["example"], media)
assert len(cases) == 7
for a, b, k in [
    ("createProfile", "assessRisk", "profile_id"),
    ("assessRisk", "simulate", "risk_id"),
    ("simulate", "createPlan", "simulation_id"),
    ("createPlan", "decide", "parameter_hash"),
    ("decide", "recordOutcome", "decision_id"),
]:
    assert cases[a][1][k] == cases[b][0][k]
plan, saved_plan, _ = cases["createPlan"]
assert plan == saved_plan["data"]
assert saved_plan["revision"] == cases["decide"][0]["revision"]
original = cases["recordOutcome"][1]
correction, revised, _ = cases["correctOutcome"]
assert original["outcome_id"] == revised["outcome_id"]
assert correction["base_revision"] == original["revision"] == revised["revision"] - 1
assert revised["data"] == {**original["data"], "actual_cash": correction["actual_cash"]}

p, _, m = cases["createProfile"]
for k in ["fixed_cost", "recipes", "opening_cash"]:
    check(m, {x: y for x, y in p.items() if x != k}, False)
s, r, m = cases["simulate"]
broken = copy.deepcopy(s)
del broken["options"][2]["purchases"]
check(m, broken, False)
for x, y in zip(s["options"], r["options"], strict=True):
    assert x["option_id"] == y["option_id"]
    v = x["units_sold"]
    q = x["purchases"][0]["quantity"] if "purchases" in x else v
    cash = p["opening_cash"] - p["fixed_cost"] + x["unit_price"] * v - q * 7000
    assert (cash, cash - 1200000, cash - p["reserve"]) == (
        y["closing_cash"],
        y["benefit"],
        y["reserve_gap"],
    )
selected = next(o for o in r["options"] if o["option_id"] == plan["option_id"])
assert selected["closing_cash"] == 1250000
for name in ["recordOutcome", "correctOutcome"]:
    x, y, _ = cases[name]
    assert x["actual_cash"] == y["data"]["actual_cash"]
    assert (x["actual_cash"] - selected["closing_cash"], x["actual_cash"] - p["reserve"]) == (
        y["forecast_delta"],
        y["reserve_gap"],
    )
v, _, m = cases["recordOutcome"]
check(m, {k: x for k, x in v.items() if k != "actual_cash"}, False)
e = d["components"]["responses"]["E409"]["content"]["application/json"]
check(e, e["example"])
assert invalid == 12
print(
    f"OpenAPI valid, {len(seen)} operasi, {len(cases)} pasang contoh, "
    f"respons 409 valid dan {invalid} masukan salah ditolak."
)
