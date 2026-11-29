@echo off
setlocal
title Genshin Optimizer
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found in PATH.
  pause
  exit /b 1
)

netstat -ano | findstr /r /c:"127.0.0.1:4200 .*LISTENING" >nul
if not errorlevel 1 (
  echo [INFO] Port 4200 is already in use: http://localhost:4200/
  pause
  exit /b 0
)

echo Starting Genshin Optimizer...
echo The browser will open http://localhost:4200/ in 12 seconds.
start "" /b cmd /c "ping -n 13 127.0.0.1 >nul & start http://localhost:4200/"

node .yarn\releases\yarn-3.4.1.cjs run nx serve frontend

echo.
echo Server stopped.
pause
