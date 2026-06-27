#!/usr/bin/env python3
"""
Tanda B — verificación de seguridad automatizada (harness).
Invocado por verify.ps1 / verify.sh o directamente desde proyecto/.

Exit 0 = OK | Exit 1 = FAIL bloqueante
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(os.environ.get("ROOT", Path(__file__).resolve().parent.parent))
STACK = ROOT / "stack-tecnico.md"
FEATURES = ROOT / "features.json"

# Baseline cuando no hay herramienta externa (corporate-policies §2.1)
SECRET_GREP = [
    (re.compile(r"(?i)(password|passwd|api[_-]?key|secret|token)\s*=\s*['\"][^'\"]{8,}['\"]"), "literal tipo credencial"),
    (re.compile(r"-----BEGIN (?:RSA )?PRIVATE KEY-----"), "clave privada PEM"),
    (re.compile(r"(?i)aws[_-]?secret[_-]?access[_-]?key\s*=\s*['\"][A-Za-z0-9/+=]{20,}"), "AWS secret pattern"),
    (re.compile(r"rnd_[a-zA-Z0-9]{20,}"), "Render API key"),
    (re.compile(r"vcp_[a-zA-Z0-9]{20,}"), "Vercel token"),
    (re.compile(r"sbp_[a-zA-Z0-9]{20,}"), "Supabase publishable key"),
    (re.compile(r"sk-[a-zA-Z0-9]{20,}"), "Anthropic/OpenAI API key"),
]

SCAN_ROWS = (
    ("Escaneo secretos", "Escaneo secretos (Tanda B)"),
    ("Audit dependencias", "Audit dependencias (Tanda B)"),
    ("Análisis estático", "Análisis estático SAST (Tanda B)"),
)

PASS_RE = re.compile(
    r"(?:^|\n)\s*(?:\*\*)?(?:verdict|Veredicto)(?:\*\*)?\s*:\s*PASS\b",
    re.IGNORECASE | re.MULTILINE,
)


def ok(msg: str) -> None:
    print(f"[OK]    {msg}")


def warn(msg: str) -> None:
    print(f"[WARN]  {msg}")


def fail(msg: str) -> None:
    print(f"[FAIL]  {msg}", file=sys.stderr)
    sys.exit(1)


def read_stack() -> str:
    if not STACK.is_file():
        fail(f"No existe {STACK}")
    return STACK.read_text(encoding="utf-8")


def stack_section7_complete(stack: str) -> bool:
    if "## 7." not in stack:
        return False
    section7 = stack.split("## 7.", 1)[1]
    return "[ ]" not in section7.split("---", 1)[0]


def parse_table_command(stack: str, row_prefix: str) -> str | None:
    for line in stack.splitlines():
        if not line.strip().startswith("|"):
            continue
        if row_prefix.lower() not in line.lower():
            continue
        cells = [c.strip() for c in line.split("|")]
        if len(cells) >= 3:
            cmd = cells[2].strip().strip("`")
            return cmd
    return None


def is_na(cmd: str | None) -> bool:
    if not cmd:
        return True
    c = cmd.strip()
    if not c or c.upper() == "N/A":
        return True
    if c.startswith("{") and c.endswith("}"):
        return True
    return False


def run_shell(cmd: str, label: str) -> None:
    print(f"Ejecutando ({label}): {cmd}")
    try:
        proc = subprocess.run(
            cmd,
            shell=True,
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=600,
        )
    except subprocess.TimeoutExpired:
        fail(f"{label}: timeout (>600s)")
    out = (proc.stdout or "") + (proc.stderr or "")
    if proc.returncode != 0:
        snippet = out.strip()[:800] or f"exit {proc.returncode}"
        fail(f"{label} falló:\n{snippet}")
    ok(f"{label} limpio")


def baseline_secret_scan() -> None:
    dirs = [ROOT / d for d in ("src", "tests", "infra") if (ROOT / d).is_dir()]
    if not dirs:
        ok("Baseline secretos: sin src/tests/infra — omitido")
        return
    hits: list[str] = []
    skip_ext = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff", ".woff2", ".pdf", ".zip"}
    skip_dirs = {"node_modules", ".next", "__pycache__", ".git", ".venv", "venv"}
    for base in dirs:
        for path in base.rglob("*"):
            if not path.is_file():
                continue
            if any(part in skip_dirs for part in path.relative_to(ROOT).parts):
                continue
            if path.suffix.lower() in skip_ext:
                continue
            if path.name in ("verify_security.py",):
                continue
            try:
                text = path.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            rel = path.relative_to(ROOT).as_posix()
            for pat, desc in SECRET_GREP:
                if pat.search(text):
                    hits.append(f"{rel} — {desc}")
                    break
    if hits:
        fail("Baseline secretos detectó posibles credenciales:\n  - " + "\n  - ".join(hits[:15]))
    ok("Baseline secretos (grep) limpio")


def load_features() -> dict:
    with FEATURES.open(encoding="utf-8") as f:
        return json.load(f)


def active_awaiting_gate2(data: dict) -> dict | None:
    for feat in data.get("features", []):
        if feat.get("status") == "awaiting_gate_2":
            return feat
    return None


def validate_security_report(feat: dict) -> None:
    name = feat.get("name", "")
    applies = feat.get("security_applies")
    status = feat.get("status")

    if status not in ("awaiting_gate_2", "done"):
        ok(f"Feature '{name}': status {status} — informe security no exigido aún")
        return

    if applies is True:
        report = ROOT / "progress" / f"security_{name}.md"
        if not report.is_file():
            fail(f"security_applies=true pero falta {report.relative_to(ROOT).as_posix()}")
        content = report.read_text(encoding="utf-8")
        if not PASS_RE.search(content):
            fail(f"{report.name} sin veredicto PASS")
        if re.search(r"\|\s*(CR[IÍ]TIC[AO]|ALTA)\s*\|", content, re.I):
            # tabla con severidad abierta — heurística
            if re.search(r"Bloquea GATE 2:\s*S[ií]", content, re.I):
                fail(f"{report.name} indica bloqueo GATE 2")
        ok(f"Informe security_{name}.md con PASS")
        return

    if applies is False:
        reason = (feat.get("security_omission_reason") or "").strip()
        if len(reason) < 10:
            fail(
                f"security_applies=false requiere security_omission_reason (≥10 chars) en features.json"
            )
        ok(f"Security omitido documentado: {reason[:80]}...")
        return

    if applies is None:
        fail(
            "security_applies no evaluado — Orquestador debe fijar true/false antes de awaiting_gate_2"
        )


def main() -> None:
    print("\n-- 6. Seguridad Tanda B (verify_security.py) --")
    stack = read_stack()
    if not stack_section7_complete(stack):
        warn("stack-tecnico.md §7 incompleta — omitiendo Tanda B (normal antes de GATE 0)")
        return

    data = load_features()
    feat_g2 = active_awaiting_gate2(data)

    secret_cmd = None
    for prefix in ("Escaneo secretos",):
        secret_cmd = parse_table_command(stack, prefix)
        if secret_cmd is not None:
            break

    if is_na(secret_cmd):
        baseline_secret_scan()
    else:
        run_shell(secret_cmd, "Escaneo secretos")

    for prefix in ("Audit dependencias",):
        cmd = parse_table_command(stack, prefix)
        if cmd and not is_na(cmd):
            run_shell(cmd, "Audit dependencias")
        else:
            ok("Audit dependencias: N/A u omitido")

    for prefix in ("Análisis estático", "SAST"):
        cmd = parse_table_command(stack, prefix)
        if cmd and not is_na(cmd):
            run_shell(cmd, "SAST")
        else:
            ok("SAST: N/A u omitido")

    if feat_g2:
        validate_security_report(feat_g2)
    else:
        ok("Ninguna feature en awaiting_gate_2 — informe security no exigido")

    ok("Tanda B seguridad completada")


if __name__ == "__main__":
    main()
