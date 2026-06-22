#!/usr/bin/env bash
# smoke_bootstrap.sh — validación runtime bootstrap (pre-GATE 0)
# Ejecutar desde proyecto/: ./infra/smoke_bootstrap.sh

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HARNESS="$(cd "$ROOT/../.harness" && pwd)"
cd "$ROOT"

ok()   { printf '\033[0;32m[OK]\033[0m    %s\n' "$1"; }
fail() { printf '\033[0;31m[FAIL]\033[0m  %s\n' "$1"; exit 1; }

echo ""
echo "=== Smoke bootstrap harness + proyecto ==="

echo ""
echo "-- A. verify.sh --"
./infra/verify.sh || fail "verify.sh falló"
ok "verify.sh completado"

echo ""
echo "-- B. Plantilla feature-entry (campos Tanda B) --"
TEMPLATE="$HARNESS/templates/proyecto/feature-entry.json.template"
[ -f "$TEMPLATE" ] || fail "Falta feature-entry.json.template"
grep -q security_applies "$TEMPLATE" || fail "Plantilla sin security_applies"
grep -q security_omission_reason "$TEMPLATE" || fail "Plantilla sin security_omission_reason"
ok "Plantilla feature-entry incluye campos Tanda B"

echo ""
echo "-- C. Pipeline canónico --"
PIPELINE="$HARNESS/pipelines/feature-dev.md"
[ -f "$PIPELINE" ] || fail "Falta feature-dev.md"
for step in 12c security_scan security_applies awaiting_gate_2; do
  grep -q "$step" "$PIPELINE" || fail "feature-dev.md sin $step"
done
ok "feature-dev.md incluye pasos Tanda B / 12c"

echo ""
ok "Smoke bootstrap PASS"
echo ""
