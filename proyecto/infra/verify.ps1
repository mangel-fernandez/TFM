#Requires -Version 5.1
<#
.SYNOPSIS
  Verificación operativa del proyecto (estructura + features.json + tests opcionales).
  Ejecutar desde la carpeta proyecto/:  .\infra\verify.ps1
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Write-Ok($msg)   { Write-Host "[OK]    $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "[FAIL]  $msg" -ForegroundColor Red; exit 1 }
function Write-Warn($msg) { Write-Host "[WARN]  $msg" -ForegroundColor Yellow }

$exitCode = 0

Write-Host "`n-- 1. Ficheros base del proyecto --" -ForegroundColor Cyan
$required = @(
    "context.md",
    "stack-tecnico.md",
    "features.json",
    "progress/current.md",
    "CHECKPOINTS.md"
)
foreach ($f in $required) {
    if (-not (Test-Path (Join-Path $Root $f))) {
        Write-Fail "Falta: $f"
    }
    Write-Ok "Existe $f"
}

Write-Host "`n-- 2. Validando features.json --" -ForegroundColor Cyan
$featuresPath = Join-Path $Root "features.json"
try {
    $data = Get-Content $featuresPath -Raw | ConvertFrom-Json
} catch {
    Write-Fail "features.json no es JSON válido: $_"
}

$valid = @($data.rules.valid_status)
if (-not $valid -or $valid.Count -eq 0) {
    Write-Fail "features.json: rules.valid_status vacío"
}

$inProgress = @($data.features | Where-Object { $_.status -eq "in_progress" })
if ($data.rules.one_feature_at_a_time -eq $true -and $inProgress.Count -gt 1) {
    Write-Fail "Hay $($inProgress.Count) features in_progress (máximo 1)"
}

$dupIds = @($data.features | Group-Object -Property id | Where-Object { $_.Count -gt 1 })
if ($dupIds.Count -gt 0) {
    Write-Fail "IDs de feature duplicados: $(($dupIds | ForEach-Object { $_.Name }) -join ', ')"
}
Write-Ok "features.json válido ($($data.features.Count) features, IDs únicos)"

$needsSpec = @("awaiting_gate_1", "awaiting_gate_1_5", "in_progress", "awaiting_gate_2")
foreach ($f in $data.features) {
    if ($f.status -notin $valid) {
        Write-Fail "Feature $($f.id): status inválido '$($f.status)'"
    }
    if ($f.sdd -eq $true -and ($f.status -in $needsSpec)) {
        $specRel = $f.spec_path
        if (-not $specRel) { Write-Fail "Feature $($f.id): falta spec_path" }
        # Convención histórica: spec_path lleva prefijo "proyecto/" (relativo
        # a la raíz del repo); $Root ya ES proyecto/, así que se normaliza.
        $specRel = $specRel -replace '^proyecto/', ''
        $specFull = Join-Path $Root ($specRel -replace '/', '\')
        if (-not (Test-Path $specFull)) {
            Write-Fail "Feature $($f.id) ($($f.name)) en $($f.status) sin spec: $specRel"
        }
    }
}
Write-Ok 'Coherencia spec <-> status'

$stackPath = Join-Path $Root "stack-tecnico.md"
$stack = Get-Content $stackPath -Raw

Write-Host "`n-- 3. stack-tecnico.md §7 (checklist GATE 0) --" -ForegroundColor Cyan
if ($stack -match '## 7\.') {
    $section7 = ($stack -split '## 7\.', 2)[1]
    if ($section7 -match '\[ \]') {
        Write-Warn "stack-tecnico.md seccion 7 incompleta - normal antes de GATE 0 (tests/Tanda B omitidos en pasos 5-6)"
    } else {
        Write-Ok "stack-tecnico.md §7 completa"
    }
} else {
    Write-Warn "stack-tecnico.md sin sección 7"
}

Write-Host ""
Write-Host '-- 4. Sincronizacion harness <-> proyecto (C3) --' -ForegroundColor Cyan
$wsPath = Join-Path (Split-Path $Root -Parent) ".harness\workspace_state.md"
if (-not (Test-Path $wsPath)) {
    Write-Warn "No existe .harness/workspace_state.md - omitiendo C3"
} else {
    # -Encoding UTF8: sin él, PS 5.1 lee el fichero como ANSI y el em-dash (—)
    # usado como placeholder llega como mojibake, rompiendo la detección de
    # "sin feature activa".
    $wsLines = Get-Content $wsPath -Encoding UTF8
    $wsFeature = ($wsLines | Where-Object { $_ -match 'feature_id:' } | Select-Object -First 1) -replace '.*feature_id:\*\*\s*', '' -replace '[\*\[\]_]', '' -replace '\s.*$', '' -replace 'ninguno.*', '' -replace [string][char]0x2014, '' -replace '^-+$', ''
    $wsGate = ($wsLines | Where-Object { $_ -match 'gate_pending:' } | Select-Object -First 1) -replace '.*gate_pending:\*\*\s*', '' -replace '[\*\[\]_]', '' -replace '\s.*$', ''
    $active = @($data.features | Where-Object { $_.status -in @('awaiting_gate_1','awaiting_gate_1_5','in_progress','awaiting_gate_2','blocked') })
    $activeOne = $active | Select-Object -First 1
    $expectedGate = @{
        'awaiting_gate_1' = '1'
        'awaiting_gate_1_5' = '1.5'
        'awaiting_gate_2' = '2'
        'in_progress' = 'ninguno'
        'blocked' = $null
    }
    if ($activeOne) {
        # workspace_state.feature_id guarda el ID (F-nnn); aceptar también el
        # name por compatibilidad con estados antiguos.
        $fid = [string]$activeOne.id
        $fname = [string]$activeOne.name
        if ($wsFeature -and $wsFeature -ne $fid -and $wsFeature -ne $fname) {
            Write-Warn "C3: workspace_state.feature_id '$wsFeature' != features.json activa '$fid' ($fname)"
        } else {
            Write-Ok "feature_id alineado ($fid $fname)"
        }
        $exp = $expectedGate[[string]$activeOne.status]
        if ($exp -and $wsGate -and $wsGate -ne $exp -and $activeOne.status -ne 'blocked') {
            Write-Warn "C3: gate_pending '$wsGate' != esperado '$exp' para status $($activeOne.status)"
        } elseif ($exp) {
            Write-Ok "gate_pending coherente con status $($activeOne.status)"
        }
    } elseif ($wsFeature -and $wsFeature -notmatch "^(ninguno|-|$([char]0x2014))?$") {
        Write-Warn "C3: workspace_state tiene feature_id '$wsFeature' pero ninguna feature activa en features.json"
    } else {
        Write-Ok "Sin feature activa - C3 OK"
    }
}

Write-Host "`n-- 5. Tests (si stack-tecnico seccion 7 completa) --" -ForegroundColor Cyan
$section7Complete = $false
if ($stack -match '## 7\.') {
    $section7 = ($stack -split '## 7\.', 2)[1]
    $section7Complete = $section7 -notmatch '\[ \]'
}
if (-not $section7Complete) {
    Write-Warn "stack-tecnico.md seccion 7 incompleta - omitiendo tests (normal antes de GATE 0)"
} else {
    # Ejecución directa de ambas suites. El diseño anterior (leer el comando de la
    # tabla §2 de stack-tecnico.md) estaba roto por partida doble: el regex exigía
    # la celda exacta "Ejecutar tests" (no casaba con "Ejecutar tests backend/
    # frontend") y los comandos de la tabla usan sintaxis bash (`cd X && pytest`)
    # que Invoke-Expression en PowerShell 5.1 no puede parsear. Resultado: este
    # paso llevaba sin ejecutar ninguna suite. Detectado y corregido 2026-07-09.

    # -- Backend: pytest desde la raíz (pyproject.toml: testpaths=["tests"]) --
    $pytestExe = Join-Path $Root "src\backend\.venv\Scripts\pytest.exe"
    if (-not (Test-Path $pytestExe)) { $pytestExe = "pytest" }
    Write-Host "Ejecutando: $pytestExe tests/backend -q"
    Push-Location $Root
    try {
        & $pytestExe tests/backend -q
        if ($LASTEXITCODE -ne 0) { Write-Fail "Tests backend en rojo (exit $LASTEXITCODE)" }
        Write-Ok "Suite backend en verde"
    } finally {
        Pop-Location
    }

    # -- Frontend: vitest en modo run (sin --run, `npm test` queda en watch) --
    # Se lanza vía cmd /c con stderr fusionado: jsdom emite warnings benignos por
    # stderr ("Not implemented: navigation") y PowerShell 5.1 con EAP=Stop los
    # convierte en NativeCommandError terminal aunque la suite esté en verde.
    Write-Host "Ejecutando: npm test -- --run (src/frontend)"
    Push-Location (Join-Path $Root "src\frontend")
    try {
        cmd /c "npm test -- --run 2>&1"
        if ($LASTEXITCODE -ne 0) { Write-Fail "Tests frontend en rojo (exit $LASTEXITCODE)" }
        Write-Ok "Suite frontend en verde"
    } finally {
        Pop-Location
    }
}

Write-Host "`n-- 6. Seguridad Tanda B --" -ForegroundColor Cyan
$secScript = Join-Path $PSScriptRoot "verify_security.py"
if (Test-Path $secScript) {
    $secPy = $null
    foreach ($cand in @(@{Cmd="python"}, @{Cmd="python3"})) {
        $test = & $cand.Cmd -c "import re,json; print('ok')" 2>$null
        if ($LASTEXITCODE -eq 0 -and $test -match 'ok') { $secPy = $cand.Cmd; break }
    }
    if ($secPy) {
        $env:ROOT = $Root
        & $secPy $secScript
        if ($LASTEXITCODE -ne 0) { Write-Fail "Tanda B seguridad fallo (verify_security.py)" }
    } else {
        Write-Warn "Python 3 no disponible - omitiendo verify_security.py"
    }
} else {
    Write-Warn "No existe infra/verify_security.py - omitiendo Tanda B"
}

Write-Host "`n[OK]    Entorno proyecto listo`n" -ForegroundColor Green
exit 0
