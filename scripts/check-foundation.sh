#!/usr/bin/env bash
set -euo pipefail

head=$(git rev-parse HEAD)
base=${1:-}
printf 'Commit yang diuji: %s\n' "$head"
if [[ -z "$base" || "$base" == 0000000000000000000000000000000000000000 ]]; then
  base=$(git hash-object -t tree -w /dev/null)
  history=$head
else
  history="$base..$head"
fi

git diff --check "$base" "$head"
for file in README.md LICENSE docs/architecture/adr/0001-batas-agen.md AGENTS.md docs/{BRD,PRD,TSD,PLD,ui/DSD}.md docs/references/stack.md docs/{competition,decisions,development,testing}/README.md; do
  if [[ ! -s "$file" ]]; then
    printf 'Dokumen hilang atau kosong: %s\n' "$file" >&2
    exit 1
  fi
done
go run github.com/rhysd/actionlint/cmd/actionlint@v1.7.11 .github/workflows/*.yml
go run github.com/zricethezav/gitleaks/v8@v8.24.3 git --redact --log-opts="$history" .
