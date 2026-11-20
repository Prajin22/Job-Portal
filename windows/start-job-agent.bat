@echo off
title Job Agent - keep this window open while you use it (close it to stop)
set "PATH=%ProgramFiles%\nodejs;%USERPROFILE%\.local\bin;%PATH%"
cd /d "%~dp0..\web"

rem Already running? Just open the browser.
powershell -NoProfile -Command "try { Invoke-WebRequest http://127.0.0.1:3000 -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 (
  start "" http://127.0.0.1:3000
  exit /b 0
)

rem Open the browser as soon as the app answers.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 90; $i++) { try { Invoke-WebRequest http://127.0.0.1:3000 -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process 'http://127.0.0.1:3000'; break } catch { Start-Sleep 1 } }"

echo Job Agent is running at http://127.0.0.1:3000
echo Keep this window open while you use it. Close it when you are done.
node server.mjs start
