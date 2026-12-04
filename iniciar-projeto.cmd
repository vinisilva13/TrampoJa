@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" (
  "runtime\node.exe" "serverLocal.mjs"
) else (
  node "serverLocal.mjs"
)
pause