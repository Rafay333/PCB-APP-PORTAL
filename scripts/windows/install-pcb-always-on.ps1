# One-time on the server (Administrator PowerShell).
# Keeps both of these up across reboot, with no npm window:
#   1. InsightFace model  -> 127.0.0.1:8000  (task PCB-SmartEmployee-FaceService)
#   2. Node API           -> 0.0.0.0:4100    (task PCB-SmartEmployee-API)
# Port 4000 is Tavl.DataServer on this machine. PCB must not use it.
#
#   powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-always-on.ps1

param(
  [string]$RepoRoot = "D:\pcb-smart-employee"
)

$ErrorActionPreference = "Stop"
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
  [Security.Principal.WindowsBuiltInRole]::Administrator
)
if (-not $isAdmin) {
  throw "Open PowerShell as Administrator, then run this script again."
}

$here = $PSScriptRoot
Write-Host "Registering face model service first..."
& (Join-Path $here "install-pcb-face-task.ps1")
Write-Host "Waiting 20s so buffalo_l can start loading..."
Start-Sleep -Seconds 20
Write-Host "Registering API on port 4100..."
& (Join-Path $here "install-pcb-api-task.ps1") -RepoRoot $RepoRoot

function Wait-Url {
  param([string]$Name, [string]$Url, [hashtable]$Headers, [int]$Seconds = 90)
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    try {
      $res = Invoke-WebRequest -Uri $Url -Headers $Headers -UseBasicParsing -TimeoutSec 5
      Write-Host "$Name is live: $($res.StatusCode) $($res.Content)"
      return $true
    } catch {
      Start-Sleep -Seconds 5
    }
  } while ((Get-Date) -lt $deadline)
  Write-Host "$Name is not answering yet. Check the log printed above."
  return $false
}

$faceRoot = Join-Path $RepoRoot "face_service"
$apiKey = $null
$envFile = Join-Path $faceRoot ".env"
if (Test-Path $envFile) {
  $line = Get-Content $envFile | Where-Object { $_ -match '^\s*API_KEY\s*=' } | Select-Object -First 1
  if ($line) { $apiKey = ($line -split '=', 2)[1].Trim() }
}

$faceOk = $false
if ($apiKey) {
  $faceOk = Wait-Url -Name "Face model (port 8000)" -Url "http://127.0.0.1:8000/health" -Headers @{ "X-API-Key" = $apiKey } -Seconds 120
} else {
  Write-Host "No API_KEY in face_service\.env — skipped face health call."
}
$apiOk = Wait-Url -Name "API (port 4100)" -Url "http://127.0.0.1:4100/health" -Headers @{} -Seconds 45
$apiLog = Join-Path $RepoRoot "backend\pcb-api.log"

Write-Host ""
Write-Host "Face log: $faceRoot\face_service.log"
Write-Host "API log:  $apiLog"
if (-not $apiOk -and (Test-Path $apiLog)) {
  Write-Host "----- last lines of pcb-api.log -----"
  Get-Content $apiLog -Tail 40
}
if ($faceOk -and $apiOk) {
  Write-Host "Both are live. You can close this window."
}
if (-not $faceOk -or -not $apiOk) { exit 1 }
