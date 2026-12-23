@echo off
title CAREX PILOT Launcher
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"

echo Starting CAREX PILOT Backend (port 4000)...
start "CAREX PILOT Backend" cmd /k "set PATH=C:\Program Files\nodejs;%PATH% && cd /d "%~dp0" && node server\src\server.js"

echo Starting CAREX PILOT Frontend (port 5173)...
start "CAREX PILOT Frontend" cmd /k "set PATH=C:\Program Files\nodejs;%PATH% && cd /d "%~dp0" && npm.cmd --prefix client run dev -- --host localhost --port 5173"

echo Waiting 4 seconds before opening browser...
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
echo CAREX PILOT is running! Close the two black windows when you want to stop the servers.
