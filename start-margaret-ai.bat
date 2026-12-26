@echo off
title Margaret AI Launcher
echo Starting Margaret AI - Human-Centred Care Communication Simulator...
echo.

if not exist "%~dp0backend\.env" (
  copy "%~dp0backend\.env.example" "%~dp0backend\.env" >nul
)
if not exist "%~dp0frontend\.env" (
  copy "%~dp0frontend\.env.example" "%~dp0frontend\.env" >nul
)

start "Margaret AI Backend (Port 8000)" cmd /k "cd /d "%~dp0backend" && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
start "Margaret AI Frontend (Port 5173)" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5173"

timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173/

echo.
echo Both servers are starting!
echo   Web App:  http://127.0.0.1:5173/
echo   API Docs: http://127.0.0.1:8000/docs
echo.
pause
