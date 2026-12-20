#!/usr/bin/env bash
set -euo pipefail

cd web
npm run check
npm run build
