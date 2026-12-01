# Register face_service so the InsightFace model stays loaded. Run as Administrator:
#   powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-face-task.ps1

param(
  [string]$FaceRoot = "D:\pcb-smart-employee\face_service"
)

$ErrorActionPreference = "Stop"
$taskName = "PCB-SmartEmployee-FaceService"
$python = Join-Path $FaceRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
  throw "Missing $python — run face offline install first."
}
if (-not (Test-Path (Join-Path $FaceRoot ".env"))) {
  throw "Missing $FaceRoot\.env"
}
if (-not (Test-Path (Join-Path $FaceRoot "run.py"))) {
  throw "Missing $FaceRoot\run.py"
}

$serviceBat = Join-Path $FaceRoot "start-pcb-face-service.bat"
$serviceBatContent = @"
@echo off
cd /d "$FaceRoot"
:again
netstat -ano | findstr ":8000" | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo ===== %DATE% %TIME% face_service already listening on 8000 =====>> face_service.log
  exit /b 0
)
echo ===== %DATE% %TIME% starting face_service (loads buffalo_l) =====>> face_service.log
"$python" run.py >> face_service.log 2>&1
echo ===== %DATE% %TIME% face_service exited %ERRORLEVEL% — restart in 15s =====>> face_service.log
ping -n 16 127.0.0.1 >nul
goto again
"@
Set-Content -Path $serviceBat -Value $serviceBatContent -Encoding ASCII
Write-Host "Wrote $serviceBat with PYTHON=$python"

icacls $FaceRoot /grant "*S-1-5-18:(OI)(CI)M" /C /Q | Out-Null
$modelRoot = "D:\pcb-smart-employee\insightface-models"
if (Test-Path $modelRoot) {
  icacls $modelRoot /grant "*S-1-5-18:(OI)(CI)RX" /T /C /Q | Out-Null
}
$uploads = "D:\pcb-smart-employee\App_Data\uploads"
if (Test-Path $uploads) {
  icacls $uploads /grant "*S-1-5-18:(OI)(CI)M" /T /C /Q | Out-Null
}

try {
  Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction Stop
} catch { }

$action = New-ScheduledTaskAction -Execute $serviceBat -WorkingDirectory $FaceRoot
$boot = New-ScheduledTaskTrigger -AtStartup
$boot.Delay = "PT20S"
$watch = New-ScheduledTaskTrigger -Once -At (Get-Date).Date `
  -RepetitionInterval (New-TimeSpan -Minutes 5) `
  -RepetitionDuration (New-TimeSpan -Days 9999)
$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -MultipleInstances IgnoreNew `
  -RestartCount 999 `
  -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit ([TimeSpan]::Zero)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger @($boot, $watch) -Settings $settings -Principal $principal `
  -Description "PCB InsightFace buffalo_l on 127.0.0.1:8000, always loaded" -Force | Out-Null

Start-ScheduledTask -TaskName $taskName
Write-Host "Task '$taskName' registered and started."
Write-Host "Log: $FaceRoot\face_service.log"
Write-Host "The model stays in memory while this task is running. No public port 8000."
