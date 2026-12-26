@echo off
setlocal
cd /d "%~dp0"
title Devraj Rana - Portfolio
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 to run the local server.
  pause
  exit /b 1
)
if not exist dist\404.html (
  if not exist node_modules\vite\package.json (
    call npm ci
    if errorlevel 1 goto :failed
  )
  call npm run build
  if errorlevel 1 goto :failed
)
node scripts\serve.mjs --open
if errorlevel 1 goto :failed
exit /b 0
:failed
echo The preview could not start. Check the error above.
pause
exit /b 1
