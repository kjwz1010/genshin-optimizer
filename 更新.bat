@echo off
chcp 65001 >nul
setlocal
title Genshin Optimizer - update
cd /d "%~dp0"

set "YARN=node .yarn\releases\yarn-3.4.1.cjs"
if /i "%~1"=="check" goto checkchs

where git >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 未找到 git，请先安装并加入 PATH。
  pause
  exit /b 1
)

for /f %%i in ('git status --porcelain') do set "DIRTY=1"
if defined DIRTY (
  echo [ERROR] 工作区有未提交的改动，请先提交后再更新：
  echo         git add -A ^&^& git commit -m "wip"
  pause
  exit /b 1
)

git remote get-url upstream >nul 2>nul
if errorlevel 1 (
  echo [INFO] 添加 upstream 远程仓库...
  git remote add upstream https://github.com/frzyc/genshin-optimizer
)

echo [1/5] 拉取上游更新...
git fetch upstream --prune
if errorlevel 1 (
  echo [ERROR] git fetch 失败，请检查网络/代理。
  pause
  exit /b 1
)

set "BEHIND=0"
for /f %%i in ('git rev-list --count HEAD..upstream/master') do set "BEHIND=%%i"
set "TS="
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "TS=%%i"
if not defined TS for /f %%i in ('git rev-parse --short HEAD') do set "TS=%%i"
set "BACKUP_TAG=zh-backup-%TS%"
if "%BEHIND%"=="0" (
  echo [INFO] 已是最新版本，跳过合并。
) else (
  echo [INFO] 上游有 %BEHIND% 个新提交，开始合并...
  git tag -f "%BACKUP_TAG%" >nul 2>nul
  echo [INFO] 已创建备份标签 %BACKUP_TAG%（如需回退：git reset --hard %BACKUP_TAG%）
  git merge --no-edit upstream/master
  set "CONFLICT="
  for /f %%i in ('git diff --name-only --diff-filter=U') do set "CONFLICT=1"
  if defined CONFLICT (
    echo [ERROR] 合并存在冲突，请解决后执行：git add . ^&^& git commit
    git diff --name-only --diff-filter=U
    pause
    exit /b 1
  )
)

echo [2/5] 更新解包数据子模块...
git submodule update --init --recursive
if errorlevel 1 (
  echo [ERROR] 子模块更新失败。
  pause
  exit /b 1
)

echo [3/5] 安装依赖...
call %YARN% install
if errorlevel 1 (
  echo [ERROR] 依赖安装失败。
  pause
  exit /b 1
)

echo [4/5] 重新生成角色/武器/文本数据（可能需要几分钟）...
call %YARN% gen-file
if errorlevel 1 (
  echo [ERROR] 数据生成失败。
  pause
  exit /b 1
)

echo [5/5] 检查中文语言包...
node tools/scripts/check-chs.mjs
if errorlevel 2 echo [WARN] 有缺失的中文翻译，详见上方输出与 tmp\chs-missing.json。

netstat -ano | findstr /r /c:"127.0.0.1:4200 .*LISTENING" >nul
if not errorlevel 1 (
  echo.
  choice /c YN /n /m "4200 端口有旧服务器在运行，是否结束并重启？[Y/N] "
  if errorlevel 2 goto done
  for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:"127.0.0.1:4200 .*LISTENING"') do taskkill /F /PID %%p >nul 2>nul
)

echo 启动开发服务器，浏览器将在 12 秒后打开 http://localhost:4200/
start "" /b cmd /c "ping -n 13 127.0.0.1 >nul & start http://localhost:4200/"
call %YARN% run nx serve frontend
echo.
echo 服务器已停止。
pause
exit /b 0

:checkchs
node tools/scripts/check-chs.mjs
pause
exit /b 0

:done
echo 更新完成。运行 启动.bat 即可启动。
pause
exit /b 0
