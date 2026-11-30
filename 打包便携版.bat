@echo off
setlocal
title Genshin Optimizer - 打包便携版
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found in PATH.
  pause
  exit /b 1
)

tasklist /FI "IMAGENAME eq GenshinOptimizer.exe" 2>nul | find /I "GenshinOptimizer.exe" >nul
if not errorlevel 1 (
  echo [ERROR] 请先关闭正在运行的 GenshinOptimizer.exe，再重新打包。
  pause
  exit /b 1
)

echo Building frontend and packaging portable launcher...
node tools\scripts\package-portable.mjs
if errorlevel 1 (
  echo.
  echo [ERROR] Package failed.
  pause
  exit /b 1
)

echo.
echo Done:
echo   dist\portable\GenshinOptimizer\
echo   dist\portable\GenshinOptimizer.zip
start "" explorer "%~dp0dist\portable"
pause
