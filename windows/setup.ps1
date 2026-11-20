# Job Agent setup (runs after Install-Job-Agent.bat has Git, Node and the code).
# Safe to run again: every step skips what is already done.
$ErrorActionPreference = 'Stop'
$App  = Split-Path $PSScriptRoot -Parent
$Data = Join-Path $env:USERPROFILE 'Job-Agent-Data'

function Step($n, $msg) { Write-Host ""; Write-Host "  [$n] $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host ""; Write-Host "  PROBLEM: $msg" -ForegroundColor Red; Write-Host "  Send a photo of this window to Prajin."; exit 1 }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
              [Environment]::GetEnvironmentVariable('Path', 'User') + ';' +
              (Join-Path $env:USERPROFILE '.local\bin')
}
function Run($exe, [string[]]$argv, $where) {
  Push-Location $where
  try { & $exe @argv; if ($LASTEXITCODE -ne 0) { Fail "$exe $($argv -join ' ') failed (exit $LASTEXITCODE)" } }
  finally { Pop-Location }
}

Refresh-Path

Step 1 'Checking Node.js version'
$v = (& node -v) -replace '^v', ''
$major, $minor = ($v.Split('.') | Select-Object -First 2) | ForEach-Object { [int]$_ }
if ($major -lt 22 -or ($major -eq 22 -and $minor -lt 13)) {
  Write-Host "  Node $v is too old, updating..."
  winget upgrade --id OpenJS.NodeJS.LTS -e --silent --accept-source-agreements --accept-package-agreements
  Refresh-Path
}
Write-Host "  Node $(node -v) OK"

Step 2 'Your private data folder'
New-Item -ItemType Directory -Force -Path $Data | Out-Null
# Tells the app to keep your CV, profile and tracker here, outside the code,
# so updates never touch them. ASCII, no BOM.
[IO.File]::WriteAllText((Join-Path $App '.career-ops-data'), $Data, [Text.Encoding]::ASCII)
Write-Host "  $Data"

Step 3 'Installing app parts (a few minutes)'
Run 'npm' @('install', '--no-fund', '--no-audit') $App

Step 4 'Building the web app (a few minutes)'
Run 'npm' @('ci', '--no-fund', '--no-audit') (Join-Path $App 'web')
Run 'npm' @('run', 'build') (Join-Path $App 'web')

Step 5 'Claude Code (the AI that scores jobs and writes CVs)'
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
  Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
  Refresh-Path
  $bin = Join-Path $env:USERPROFILE '.local\bin'
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if ($userPath -notlike "*$bin*") { [Environment]::SetEnvironmentVariable('Path', "$userPath;$bin", 'User') }
}
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Fail 'Claude Code did not install.' }
Write-Host "  Claude Code OK"

Step 6 'Desktop icons'
$shell = New-Object -ComObject WScript.Shell
$desk  = [Environment]::GetFolderPath('Desktop')
$lnk = $shell.CreateShortcut((Join-Path $desk 'Job Agent.lnk'))
$lnk.TargetPath = Join-Path $App 'windows\start-job-agent.bat'
$lnk.WorkingDirectory = Join-Path $App 'web'
$lnk.WindowStyle = 7   # minimized
$lnk.IconLocation = "$env:SystemRoot\System32\imageres.dll,170"
$lnk.Description = 'Open Job Agent'
$lnk.Save()
$up = $shell.CreateShortcut((Join-Path $desk 'Update Job Agent.lnk'))
$up.TargetPath = Join-Path $App 'windows\update-job-agent.bat'
$up.WorkingDirectory = $App
$up.IconLocation = "$env:SystemRoot\System32\imageres.dll,229"
$up.Description = 'Get the latest Job Agent'
$up.Save()
Write-Host "  'Job Agent' and 'Update Job Agent' are on your desktop"

Step 7 'Sign in to Claude (one time)'
Write-Host @"
  A Claude window opens next. In it:
    1. Pick a colour theme (any), press Enter.
    2. Choose 'Claude account with subscription' and sign in with your Claude Pro account in the browser.
    3. If it asks to trust the folder, choose Yes.
    4. When you see the chat box, type  /exit  and press Enter.
"@
Read-Host '  Press Enter to open Claude'
Start-Process -FilePath (Get-Command claude).Source -WorkingDirectory $App -Wait

Write-Host ""
Write-Host "  All done! Double-click 'Job Agent' on your desktop to start." -ForegroundColor Green
