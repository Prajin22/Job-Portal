@echo off
title Job Agent - updating
set "PATH=%ProgramFiles%\Git\cmd;%ProgramFiles%\nodejs;%USERPROFILE%\.local\bin;%PATH%"
cd /d "%~dp0.."
echo Getting the latest Job Agent... (your CV and data are not touched)
git pull --ff-only
if errorlevel 1 (
  echo Update could not download. Send a photo of this window to Prajin.
  pause
  exit /b 1
)
call npm install --no-fund --no-audit
cd web
call npm ci --no-fund --no-audit
call npm run build
if errorlevel 1 (
  echo Build failed. Send a photo of this window to Prajin.
  pause
  exit /b 1
)
echo.
echo Updated. Close this window and open Job Agent again.
pause
