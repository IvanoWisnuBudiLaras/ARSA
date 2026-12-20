#!/usr/bin/env bash
set -euo pipefail

# Penanda tetap memberi lokasi kegagalan tanpa meneruskan isi diff ke log runner.
stage=git
trap 'printf "gate:%s\n" "$stage"' ERR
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
git diff --check HEAD
git diff --cached --check
stage=dokumen
for file in docs/architecture/{sistem,data,keamanan,agen}.md docs/api/{README.md,openapi.yaml} docs/operations/runbook.md docs/ui/perjalanan.md \
  docs/testing/{penerimaan,keterlacakan}.md scripts/check_api_examples.py docs/testing/{QUALITY-GATES,TESTING-STRATEGY,AGENT-EVALUATION}.md \
  .github/pull_request_template.md scripts/quality.py scripts/evaluate_prompts.py tests/fixtures/agent/prompt.json tests/quality/{test_fixtures,test_runner}.py \
  README.md LICENSE docs/architecture/arsip/tanggung-jawab.md AGENTS.md docs/{BRD,PRD,TSD,PLD,ui/DSD}.md docs/references/{stack,harga}.md docs/development/{roadmap.md,urutan-issue.md,keputusan.csv} docs/{competition,decisions,development,testing}/README.md; do
  if [[ ! -s "$file" ]]; then
    printf 'Dokumen hilang atau kosong: %s\n' "$file" >&2
    printf "gate:%s\n" "$stage"
    exit 1
  fi
done
stage=actionlint
shopt -s nullglob
workflows=(.github/workflows/*.yml .github/workflows/*.yaml)
[[ -s .github/workflows/ci.yml ]]
go run github.com/rhysd/actionlint/cmd/actionlint@v1.7.11 "${workflows[@]}"
stage=gitleaks
go run github.com/zricethezav/gitleaks/v8@v8.24.3 git --redact --log-opts="$history" .
