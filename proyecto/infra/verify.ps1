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
Write-Ok "features.json válido ($($data.features.Count) features)"

$needsSpec = @("awaiting_gate_1", "awaiting_gate_1_5", "in_progress", "awaiting_gate_2")
foreach ($f in $data.features) {
    if ($f.status -notin $valid) {
        Write-Fail "Feature $($f.id): status inválido '$($f.status)'"
    }
    if ($f.sdd -eq $true -and ($f.status -in $needsSpec)) {
        $specRel = $f.spec_path
        if (-not $specRel) { Write-Fail "Feature $($f.id): falta spec_path" }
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
    $wsLines = Get-Content $wsPath
    $wsFeature = ($wsLines | Where-Object { $_ -match 'feature_id:' } | Select-Object -First 1) -replace '.*feature_id:\*\*\s*', '' -replace '[\*\[\]_]', '' -replace '\s.*$', '' -replace 'ninguno.*', ''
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
        $fname = [string]$activeOne.name
        if ($wsFeature -and $fname -and $wsFeature -ne $fname) {
            Write-Warn "C3: workspace_state.feature_id '$wsFeature' != features.json activa '$fname'"
        } else {
            Write-Ok "feature_id alineado ($fname)"
        }
        $exp = $expectedGate[[string]$activeOne.status]
        if ($exp -and $wsGate -and $wsGate -ne $exp -and $activeOne.status -ne 'blocked') {
            Write-Warn "C3: gate_pending '$wsGate' != esperado '$exp' para status $($activeOne.status)"
        } elseif ($exp) {
            Write-Ok "gate_pending coherente con status $($activeOne.status)"
        }
    } elseif ($wsFeature -and $wsFeature -notmatch '^(ninguno)?$') {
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
    $testCmd = $null
    if ($stack -match '\|\s*Ejecutar tests\s*\|\s*([^|]+)\|') {
        $testCmd = $Matches[1].Trim()
    }
    if ([string]::IsNullOrWhiteSpace($testCmd) -or $testCmd -match '^\s*$') {
        Write-Warn "No hay comando de tests en stack-tecnico.md §2"
    } else {
        Write-Host "Ejecutando: $testCmd"
        Push-Location $Root
        try {
            Invoke-Expression $testCmd
            if ($LASTEXITCODE -ne 0) { Write-Fail "Tests en rojo (exit $LASTEXITCODE)" }
            Write-Ok "Suite en verde"
        } catch {
            Write-Fail "Error ejecutando tests: $_"
        } finally {
            Pop-Location
        }
    }
}

Write-Host "`n-- 6. Seguridad Tanda B --" -ForegroundColor Cyan
$secScript = Join-Path $PSScriptRoot "verify_security.py"
if (Test-Path $secScript) {
    $ran = $false
    if (Get-Command py -ErrorAction SilentlyContinue) {
        $env:ROOT = $Root
        & py -3 $secScript
        if ($LASTEXITCODE -ne 0) { Write-Fail "Tanda B seguridad fallo (verify_security.py)" }
        $ran = $true
    } elseif (Get-Command python3 -ErrorAction SilentlyContinue) {
        $env:ROOT = $Root
        & python3 $secScript
        if ($LASTEXITCODE -ne 0) { Write-Fail "Tanda B seguridad fallo (verify_security.py)" }
        $ran = $true
    } else {
        $python = Get-Command python -ErrorAction SilentlyContinue
        if ($python -and $python.Source -notmatch 'WindowsApps') {
            $env:ROOT = $Root
            & python $secScript
            if ($LASTEXITCODE -ne 0) { Write-Fail "Tanda B seguridad fallo (verify_security.py)" }
            $ran = $true
        }
    }
    if (-not $ran) {
        Write-Warn "Python 3 no encontrado (py -3 / python3) - omitiendo verify_security.py"
    }
} else {
    Write-Warn "No existe infra/verify_security.py - omitiendo Tanda B"
}

Write-Host "`n[OK]    Entorno proyecto listo`n" -ForegroundColor Green
exit 0
