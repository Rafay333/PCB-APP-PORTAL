# Register PCB Node API to start at Windows boot and stay up (no open window).
# Port 4000 on this server belongs to Tavl.DataServer. PCB uses 4100 and never stops Tavl.
# Run once as Administrator on the server:
#   powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-api-task.ps1

param(
  [string]$RepoRoot = "D:\pcb-smart-employee",
  [int]$Port = 4100
)

$ErrorActionPreference = "Stop"
$backend = Join-Path $RepoRoot "backend"
$taskName = "PCB-SmartEmployee-API"

if (-not (Test-Path (Join-Path $backend "dist\server.js"))) {
  throw "Build the API first: cd $backend; npm run build"
}
if (-not (Test-Path (Join-Path $backend ".env"))) {
  throw "Missing $backend\.env"
}

Write-Host "Stopping only the PCB API task. Tavl.DataServer is left running."
try { Stop-ScheduledTask -TaskName $taskName -ErrorAction Stop } catch { }
try { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction Stop } catch { }
Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object {
  $_.CommandLine -like "*dist\server.js*" -or $_.CommandLine -like "*dist/server.js*"
} | ForEach-Object {
  Write-Host "Stopping PCB API PID $($_.ProcessId)"
  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}

$envPath = Join-Path $backend ".env"
$envLines = @(Get-Content $envPath)
$portSet = $false
$envLines = @(foreach ($line in $envLines) {
  if ($line -match '^\s*PORT\s*=') {
    $portSet = $true
    "PORT=$Port"
  } else {
    $line
  }
})
if (-not $portSet) { $envLines = @("PORT=$Port") + $envLines }
Set-Content -Path $envPath -Value $envLines -Encoding ASCII
Write-Host "Set PORT=$Port in $envPath (port 4000 stays with Tavl.DataServer)."

$nodeExe = (Get-Command node -ErrorAction Stop).Source
$serviceBat = Join-Path $backend "start-pcb-api-service.bat"
$serviceBatContent = @"
@echo off
cd /d "$backend"
set PORT=$Port
echo ===== %DATE% %TIME% launcher port %PORT% =====>> pcb-api.log
if not exist "dist\server.js" (
  echo dist\server.js missing>> pcb-api.log
  exit /b 1
)
:again
curl.exe -s -f -m 3 --noproxy "*" -o NUL http://127.0.0.1:%PORT%/health
if not errorlevel 1 (
  echo ===== %DATE% %TIME% PCB API already up on port %PORT% =====>> pcb-api.log
  exit /b 0
)
echo ===== %DATE% %TIME% starting PCB API on port %PORT% =====>> pcb-api.log
"$nodeExe" dist\server.js >> pcb-api.log 2>&1
echo ===== %DATE% %TIME% PCB API exited %ERRORLEVEL% restart in 10s =====>> pcb-api.log
ping -n 11 127.0.0.1 >nul
goto again
"@
Set-Content -Path $serviceBat -Value $serviceBatContent -Encoding ASCII
Write-Host "Wrote $serviceBat with NODE=$nodeExe PORT=$Port"

Write-Host "Granting SYSTEM access to the API folder..."
icacls $backend /grant "*S-1-5-18:(OI)(CI)M" /T /C /Q | Out-Null

netsh advfirewall firewall delete rule name="PCB Smart Employee API" | Out-Null
netsh advfirewall firewall add rule name="PCB Smart Employee API" dir=in action=allow protocol=TCP localport=$Port | Out-Null
Write-Host "Windows firewall allows inbound TCP $Port. Also allow $Port on the hosting panel."

$action = New-ScheduledTaskAction -Execute $serviceBat -WorkingDirectory $backend
$boot = New-ScheduledTaskTrigger -AtStartup
$boot.Delay = "PT45S"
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
  -Description "PCB Smart Employee API (Node) on port $Port. Does not use port 4000 (Tavl.DataServer)." -Force | Out-Null

Start-ScheduledTask -TaskName $taskName
Write-Host "Scheduled task '$taskName' registered and started."
Write-Host "Log: $backend\pcb-api.log"
Write-Host "Test: curl.exe -m 5 --noproxy * http://127.0.0.1:${Port}/health"
