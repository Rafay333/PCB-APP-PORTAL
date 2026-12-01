@echo off
REM Manual / fallback starter. Prefer the scheduled task (start-pcb-api-service.bat).
cd /d "D:\pcb-smart-employee\backend"
if exist "D:\pcb-smart-employee\backend\start-pcb-api-service.bat" (
  call "D:\pcb-smart-employee\backend\start-pcb-api-service.bat"
  exit /b %ERRORLEVEL%
)
if not exist "dist\server.js" (
  echo dist\server.js missing. Run: npm run build>> "pcb-api.log"
  exit /b 1
)
if exist "C:\Program Files\nodejs\node.exe" (
  set "NODE_EXE=C:\Program Files\nodejs\node.exe"
) else (
  set "NODE_EXE=node"
)
set PORT=4100
:again
curl.exe -s -f -m 3 --noproxy "*" -o NUL http://127.0.0.1:4100/health
if not errorlevel 1 (
  echo ===== %DATE% %TIME% PCB API already up on port 4100 =====>> "pcb-api.log"
  exit /b 0
)
echo ===== %DATE% %TIME% starting PCB API on port 4100 =====>> "pcb-api.log"
"%NODE_EXE%" dist\server.js >> "pcb-api.log" 2>&1
echo ===== %DATE% %TIME% PCB API exited %ERRORLEVEL% — restart in 10s =====>> "pcb-api.log"
ping -n 11 127.0.0.1 >nul
goto again
