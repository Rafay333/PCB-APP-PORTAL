@echo off
REM Manual / fallback starter. Prefer the scheduled task (start-pcb-face-service.bat).
cd /d "D:\pcb-smart-employee\face_service"
if exist "D:\pcb-smart-employee\face_service\start-pcb-face-service.bat" (
  call "D:\pcb-smart-employee\face_service\start-pcb-face-service.bat"
  exit /b %ERRORLEVEL%
)
if not exist ".venv\Scripts\python.exe" (
  echo .venv missing>> "%CD%\face_service.log"
  exit /b 1
)
:again
netstat -ano | findstr ":8000" | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo ===== %DATE% %TIME% face_service already listening on 8000 =====>> "%CD%\face_service.log"
  exit /b 0
)
echo ===== %DATE% %TIME% starting face_service =====>> "%CD%\face_service.log"
".venv\Scripts\python.exe" run.py >> "%CD%\face_service.log" 2>&1
echo ===== %DATE% %TIME% face_service exited %ERRORLEVEL% — restart in 15s =====>> "%CD%\face_service.log"
ping -n 16 127.0.0.1 >nul
goto again
