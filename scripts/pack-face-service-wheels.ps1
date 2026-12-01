# Rebuild wheel bundle on laptop (needs MSVC only on laptop if wheel missing).
# Output: face_service-wheels\ (~250 MB) — zip and copy to server.

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$wheels = Join-Path $repoRoot 'face_service-wheels'
$venvPy = Join-Path $repoRoot 'SmartSWM\SmartSWM\face_service\venv\Scripts\python.exe'
$req = Join-Path $repoRoot 'SmartSWM\SmartSWM\face_service\requirements.txt'

if (-not (Test-Path $venvPy)) {
    throw "Laptop SmartSWM venv not found. Build insightface once on laptop with MSVC first."
}

New-Item -ItemType Directory -Force -Path $wheels | Out-Null

& $venvPy -m pip wheel insightface==0.7.3 -w $wheels
& $venvPy -m pip download -r $req -d $wheels

Copy-Item (Join-Path $wheels 'INSTALL_ON_SERVER.ps1') -Force -ErrorAction SilentlyContinue
Write-Host "Bundle ready: $wheels"
Write-Host "Zip it and copy to D:\pcb-smart-employee\face_service-wheels on the server."