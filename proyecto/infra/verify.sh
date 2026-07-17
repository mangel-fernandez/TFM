#!/usr/bin/env bash
# verify.sh — Verificación operativa del proyecto
# Ejecutar desde proyecto/: ./infra/verify.sh

set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export ROOT

ok()   { printf '\033[0;32m[OK]\033[0m    %s\n' "$1"; }
fail() { printf '\033[0;31m[FAIL]\033[0m  %s\n' "$1"; exit 1; }
warn() { printf '\033[0;33m[WARN]\033[0m  %s\n' "$1"; }

echo ""
echo "-- 1. Ficheros base del proyecto --"
for f in context.md stack-tecnico.md features.json progress/current.md CHECKPOINTS.md; do
  [ -f "$f" ] || fail "Falta: $f"
  ok "Existe $f"
done

echo ""
echo "-- 2. Validando features.json --"
PYTHONIOENCODING=utf-8 python3 - <<'PY' || fail "Validación features.json"
import json, os, sys
root = os.environ.get("ROOT", ".")
with open(os.path.join(root, "features.json"), encoding="utf-8") as f:
    data = json.load(f)
valid = set(data.get("rules", {}).get("valid_status", []))
if not valid:
    print("[FAIL]  rules.valid_status vacío"); sys.exit(1)
in_prog = [x for x in data["features"] if x.get("status") == "in_progress"]
if data.get("rules", {}).get("one_feature_at_a_time") and len(in_prog) > 1:
    print(f"[FAIL]  {len(in_prog)} features in_progress (máximo 1)"); sys.exit(1)
ids = [x.get("id") for x in data["features"]]
dups = sorted({i for i in ids if ids.count(i) > 1})
if dups:
    print(f"[FAIL]  IDs de feature duplicados: {', '.join(dups)}"); sys.exit(1)
needs_spec = {"awaiting_gate_1", "awaiting_gate_1_5", "in_progress", "awaiting_gate_2"}
for feat in data["features"]:
    st = feat.get("status")
    if st not in valid:
        print(f"[FAIL]  Feature {feat.get('id')}: status inválido '{st}'"); sys.exit(1)
    if feat.get("sdd") and st in needs_spec:
        sp = feat.get("spec_path")
        if not sp:
            print(f"[FAIL]  Feature {feat.get('id')}: falta spec_path"); sys.exit(1)
        # Convención histórica: spec_path lleva prefijo "proyecto/" (relativo
        # a la raíz del repo); root ya ES proyecto/, así que se normaliza.
        sp = sp.removeprefix("proyecto/")
        if not os.path.isfile(os.path.join(root, sp.replace("/", os.sep))):
            print(f"[FAIL]  Feature {feat.get('id')} sin spec: {sp}"); sys.exit(1)
print(f"[OK]    features.json válido ({len(data['features'])} features)")
PY

echo ""
echo "-- 3. stack-tecnico.md §7 (checklist GATE 0) --"
if grep -q '## 7\.' stack-tecnico.md 2>/dev/null; then
  if grep -A30 '## 7\.' stack-tecnico.md | grep -q '\[ \]'; then
    warn "stack-tecnico.md §7 incompleta — normal antes de GATE 0"
  else
    ok "stack-tecnico.md §7 completa"
  fi
else
  warn "stack-tecnico.md sin sección 7"
fi

echo ""
echo "-- 4. Sincronización harness ↔ proyecto (C3) --"
WS="../.harness/workspace_state.md"
if [ ! -f "$WS" ]; then
  warn "No existe .harness/workspace_state.md — omitiendo C3"
else
  PYTHONIOENCODING=utf-8 python3 - <<'PY' || true
import json, os, re, sys
root = os.environ.get("ROOT", ".")
ws_path = os.path.join(os.path.dirname(root), ".harness", "workspace_state.md")
with open(os.path.join(root, "features.json"), encoding="utf-8") as f:
    data = json.load(f)
text = open(ws_path, encoding="utf-8").read()
def field(name):
    m = re.search(rf"\*\*{name}:\*\*\s*[^\n]*", text)
    if not m: return ""
    v = re.sub(r"[\*_\[\]]", "", m.group(0).split(":", 1)[-1]).strip()
    return v.split()[0] if v else ""
ws_feat = field("feature_id")
ws_gate = field("gate_pending")
active = [x for x in data["features"] if x.get("status") in (
    "awaiting_gate_1", "awaiting_gate_1_5", "in_progress", "awaiting_gate_2", "blocked")]
exp_gate = {"awaiting_gate_1": "1", "awaiting_gate_1_5": "1.5", "awaiting_gate_2": "2", "in_progress": "ninguno"}
if active:
    feat = active[0]
    # workspace_state.feature_id guarda el ID (F-nnn); aceptar también el
    # name por compatibilidad con estados antiguos.
    fid = feat.get("id", "")
    fname = feat.get("name", "")
    if ws_feat and ws_feat not in (fid, fname, "ninguno"):
        print(f"[WARN]  C3: workspace feature_id '{ws_feat}' ≠ features.json '{fid}' ({fname})")
    else:
        print(f"[OK]    feature_id alineado ({fid} {fname})")
    st = feat.get("status")
    exp = exp_gate.get(st)
    if exp and ws_gate and ws_gate != exp and st != "blocked":
        print(f"[WARN]  C3: gate_pending '{ws_gate}' ≠ esperado '{exp}' para {st}")
    elif exp:
        print(f"[OK]    gate_pending coherente con status {st}")
elif ws_feat and ws_feat not in ("", "ninguno", "—", "-"):
    print(f"[WARN]  C3: workspace feature_id '{ws_feat}' sin feature activa en features.json")
else:
    print("[OK]    Sin feature activa — C3 OK")
PY
fi

echo ""
echo "-- 5. Tests (si stack-tecnico §7 completa) --"
STACK="stack-tecnico.md"
SECTION7_OK=0
if grep -q '## 7\.' "$STACK" 2>/dev/null && ! grep -A20 '## 7\.' "$STACK" | grep -q '\[ \]'; then
  SECTION7_OK=1
fi
if [ "$SECTION7_OK" -eq 0 ]; then
  warn "stack-tecnico.md §7 incompleta — omitiendo tests (normal antes de GATE 0)"
else
  # Ejecución directa de ambas suites. El diseño anterior (leer el comando de la
  # tabla §2) estaba roto: el regex exigía la celda exacta "Ejecutar tests" y no
  # casaba con "Ejecutar tests backend/frontend" — este paso llevaba sin ejecutar
  # ninguna suite. Detectado y corregido 2026-07-09 (paridad con verify.ps1).
  PYTEST_BIN="src/backend/.venv/Scripts/pytest.exe"
  [ -x "$PYTEST_BIN" ] || PYTEST_BIN="src/backend/.venv/bin/pytest"
  [ -x "$PYTEST_BIN" ] || PYTEST_BIN="pytest"
  echo "Ejecutando: $PYTEST_BIN tests/backend -q"
  "$PYTEST_BIN" tests/backend -q || fail "Tests backend en rojo"
  ok "Suite backend en verde"

  echo "Ejecutando: npm test -- --run (src/frontend)"
  (cd src/frontend && npm test -- --run) || fail "Tests frontend en rojo"
  ok "Suite frontend en verde"
fi

echo ""
echo "-- 6. Seguridad Tanda B --"
if [ -f "infra/verify_security.py" ]; then
  export ROOT="$ROOT"
  python3 infra/verify_security.py || fail "Tanda B seguridad falló (verify_security.py)"
else
  warn "No existe infra/verify_security.py — omitiendo Tanda B"
fi

echo ""
ok "Entorno proyecto listo"
echo ""
