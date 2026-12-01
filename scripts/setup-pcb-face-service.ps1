# Copy SmartSWM face_service to a deploy folder (excludes venv).
param(
    [string]$Dest = "D:\pcb-smart-employee\face-service"
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$src = Join-Path $repoRoot "SmartSWM\SmartSWM\face_service"

if (-not (Test-Path $src)) {
    throw "Source not found: $src"
}

New-Item -ItemType Directory -Path $Dest -Force | Out-Null

robocopy $src $Dest /E /XD venv .venv __pycache__ .git /XF .env /NFL /NDL /NJH /NJS /NC /NS /NP
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with $LASTEXITCODE" }

Write-Host "Face service copied to $Dest"
Write-Host "Next: create .venv, pip install -r requirements.txt, copy .env.example to .env, python run.py"