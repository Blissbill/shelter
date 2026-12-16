@echo off
setlocal
cd /d "%~dp0"
set "TEMP=%CD%\.codex\tmp"
set "TMP=%TEMP%"
if not exist "%TEMP%" mkdir "%TEMP%"
where node.exe >nul 2>nul
if errorlevel 1 set "PATH=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;%PATH%"
echo SHELTER http://127.0.0.1:4173/shelter/
node.exe node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 4173 --strictPort
if errorlevel 1 pause
