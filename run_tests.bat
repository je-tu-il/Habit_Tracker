@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\ (
  call npm ci
  if errorlevel 1 exit /b 1
)
call npm run typecheck
if errorlevel 1 exit /b 1
call npm run lint
exit /b %errorlevel%
