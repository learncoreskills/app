#!/usr/bin/env bash
# Pre-commit validation suite: lint -> typecheck -> test -> coverage.
# Stops at the first failing step and reports it clearly.
set -uo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

steps=(
  "lint:npm run lint"
  "typecheck:npm run typecheck"
  "test:npm run test"
  "coverage:npm run coverage"
)

for step in "${steps[@]}"; do
  name="${step%%:*}"
  cmd="${step#*:}"
  echo "==> $name ($cmd)"
  if ! $cmd; then
    echo "FAIL: $name"
    exit 1
  fi
  echo "OK: $name"
done

echo "ALL PASS"
