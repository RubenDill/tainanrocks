@echo off
rem Double-click to open the local copy of Tainan Squeeze in your browser (Windows).
rem Keep this window open while you use it; close it to stop.
title Tainan Squeeze (local copy)
cd /d "%~dp0"
where node >/dev/null 2>nul
if errorlevel 1 goto powershell
node server\serve.mjs --open
goto stopped
:powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server\serve.ps1" -Open
:stopped
echo.
echo The server has stopped.
pause
