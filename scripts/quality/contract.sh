#!/usr/bin/env bash
set -euo pipefail

cd web
npx vitest run src/tests/decision.test.ts
