#Requires -Version 5.1
<#
.SYNOPSIS
  Smoke test de bootstrap — validación runtime del entorno operativo (pre-GATE 0).
  Ejecutar desde proyecto/: .\infra\smoke_bootstrap.ps1
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Write-Ok($msg)   { Write-Host "[OK]    $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "[FAIL]  $msg" -ForegroundColor Red; exit 1 }

Write-Host "`n=== Smoke bootstrap harness + proyecto ===" -ForegroundColor Cyan

Write-Host "`n-- A. verify.ps1 (estructura + Tanda B) --" -ForegroundColor Cyan
& (Join-Path $PSScriptRoot "verify.ps1")
if ($LASTEXITCODE -ne 0) { Write-Fail "verify.ps1 falló (exit $LASTEXITCODE)" }
Write-Ok "verify.ps1 completado"

Write-Host "`n-- B. Plantilla feature-entry (campos Tanda B) --" -ForegroundColor Cyan
$template = Join-Path (Split-Path $Root -Parent) ".harness\templates\proyecto\feature-entry.json.template"
if (-not (Test-Path $template)) { Write-Fail "Falta plantilla feature-entry.json.template" }
$t = Get-Content $template -Raw
foreach ($field in @("security_applies", "security_omission_reason")) {
    if ($t -notmatch $field) { Write-Fail "Plantilla feature-entry sin campo $field" }
}
Write-Ok "Plantilla feature-entry incluye security_applies y security_omission_reason"

Write-Host "`n-- C. Pipeline canónico referenciado --" -ForegroundColor Cyan
$pipeline = Join-Path (Split-Path $Root -Parent) ".harness\pipelines\feature-dev.md"
if (-not (Test-Path $pipeline)) { Write-Fail "Falta feature-dev.md" }
$p = Get-Content $pipeline -Raw
foreach ($step in @("12c", "security_scan", "security_applies", "awaiting_gate_2")) {
    if ($p -notmatch [regex]::Escape($step)) { Write-Fail "feature-dev.md sin referencia a $step" }
}
Write-Ok "feature-dev.md incluye pasos Tanda B / 12c"

Write-Host "`n[OK]    Smoke bootstrap PASS`n" -ForegroundColor Green
exit 0
