# Serve the built admin portal at Windows boot. Does not touch port 4000 (Tavl) or the API on 4100.
# Run once as Administrator on the server, after portal\dist exists:
#   powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-portal-task.ps1

param(
  [string]$RepoRoot = "D:\pcb-smart-employee",
  [int]$Port = 4101
)

$ErrorActionPreference = "Stop"
$portal = Join-Path $RepoRoot "portal"
$dist = Join-Path $portal "dist"
$taskName = "PCB-SmartEmployee-Portal"

if (-not (Test-Path (Join-Path $dist "index.html"))) {
  throw "Build the portal first and copy portal\dist to $dist"
}

Write-Host "Stopping only the PCB portal task. Tavl and the API are left running."
try { Stop-ScheduledTask -TaskName $taskName -ErrorAction Stop } catch { }
try { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction Stop } catch { }
Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
  $procId = $_.OwningProcess
  Write-Host "Stopping process on port $Port PID $procId"
  Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
}

$nodeExe = (Get-Command node -ErrorAction Stop).Source
$serverJs = Join-Path $RepoRoot "scripts\windows\serve-portal.mjs"
if (-not (Test-Path $serverJs)) {
  throw "Missing $serverJs"
}

$serviceBat = Join-Path $portal "start-pcb-portal-service.bat"
$serviceBatContent = @"
@echo off
cd /d "$portal"
set PORT=$Port
set HOST=0.0.0.0
set PORTAL_ROOT=$dist
echo ===== %DATE% %TIME% portal launcher port %PORT% =====>> portal.log
:again
curl.exe -s -f -m 3 --noproxy "*" -o NUL http://127.0.0.1:%PORT%/
if not errorlevel 1 (
  echo ===== %DATE% %TIME% portal already up on port %PORT% =====>> portal.log
  exit /b 0
)
echo ===== %DATE% %TIME% starting portal on port %PORT% =====>> portal.log
"$nodeExe" "$serverJs" >> portal.log 2>&1
echo ===== %DATE% %TIME% portal exited %ERRORLEVEL% restart in 10s =====>> portal.log
ping -n 11 127.0.0.1 >nul
goto again
"@
Set-Content -Path $serviceBat -Value $serviceBatContent -Encoding ASCII

icacls $portal /grant "*S-1-5-18:(OI)(CI)M" /T /C /Q | Out-Null
netsh advfirewall firewall delete rule name="PCB Smart Employee Portal" | Out-Null
netsh advfirewall firewall add rule name="PCB Smart Employee Portal" dir=in action=allow protocol=TCP localport=$Port | Out-Null

$action = New-ScheduledTaskAction -Execute $serviceBat -WorkingDirectory $portal
$boot = New-ScheduledTaskTrigger -AtStartup
$boot.Delay = "PT50S"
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
  -Description "PCB Smart Employee admin portal on port $Port. Does not use port 4000 or 4100." -Force | Out-Null

Start-ScheduledTask -TaskName $taskName
Write-Host "Scheduled task '$taskName' started."
Write-Host "Portal address: http://pcb.asktech.com.pk:${Port}/"
Write-Host "DNS A record required: pcb.asktech.com.pk -> 223.123.65.59"
Write-Host "Also allow TCP $Port on the hosting panel, same as port 4100."
