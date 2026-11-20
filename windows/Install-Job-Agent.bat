@echo off
setlocal
title Job Agent - installer
echo.
echo  ==================================================
echo    Job Agent installer
echo  ==================================================
echo.
echo  This installs Git, Node.js, Claude Code and the Job Agent app,
echo  then puts a "Job Agent" icon on your desktop.
echo.
echo  - If Windows asks "Do you want to allow this app to make changes", click Yes.
echo  - A GitHub sign-in window will open once. Sign in with your GitHub account.
echo  - It takes 10-20 minutes depending on your internet.
echo.
pause

where winget >nul 2>nul
if errorlevel 1 (
  echo.
  echo  winget is missing. Open Microsoft Store, update "App Installer", then run this again.
  pause
  exit /b 1
)

if not exist "%ProgramFiles%\Git\cmd\git.exe" (
  echo.
  echo  [1/3] Installing Git...
  winget install --id Git.Git -e --silent --accept-source-agreements --accept-package-agreements
)
if not exist "%ProgramFiles%\nodejs\node.exe" (
  echo.
  echo  [2/3] Installing Node.js...
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-source-agreements --accept-package-agreements
)
set "PATH=%ProgramFiles%\Git\cmd;%ProgramFiles%\nodejs;%PATH%"

if not exist "%ProgramFiles%\Git\cmd\git.exe" (
  echo  Git did not install. Restart the laptop and run this installer again.
  pause
  exit /b 1
)

set "APPDIR=%USERPROFILE%\Job-Agent"
echo.
echo  [3/3] Downloading Job Agent to %APPDIR% ...
if exist "%APPDIR%\.git" (
  git -C "%APPDIR%" pull --ff-only
) else (
  git clone https://github.com/Prajin22/Job-Portal.git "%APPDIR%"
)
if not exist "%APPDIR%\windows\setup.ps1" (
  echo.
  echo  Could not download Job Agent. Check that you accepted the GitHub invite,
  echo  then run this installer again.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%APPDIR%\windows\setup.ps1"
echo.
pause
