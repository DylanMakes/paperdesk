@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 20 or newer, then run this launcher again.
  pause
  exit /b 1
)
if not defined PORT set PORT=4173
start "" "http://127.0.0.1:%PORT%"
node server.mjs
pause
