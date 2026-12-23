@echo off
title CAREX PILOT — Instant Phone Link (HTTPS Tunnel)
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%LOCALAPPDATA%\cloudflared;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

echo ============================================================
echo   CAREX PILOT — Instant Phone & Anywhere Demo Link
echo ============================================================
echo.
echo 1. Building latest web app bundle (if needed)...
if not exist "client\dist\index.html" (
  call npm --prefix client run build
)

echo 2. Starting CAREX PILOT server on port 4000...
start "CAREX PILOT Server" cmd /k "set PATH=C:\Program Files\nodejs;%%PATH%% && cd /d "%~dp0" && node server/src/server.js"
timeout /t 3 /nobreak >nul

echo 3. Opening HTTPS Tunnel for Mobile Phones (4G/5G/Any Wi-Fi)...
where cloudflared >nul 2>&1
if %errorlevel% neq 0 (
  echo.
  echo cloudflared is not installed yet. Installing via winget...
  winget install --id Cloudflare.cloudflared --accept-source-agreements --accept-package-agreements
  set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;C:\Program Files (x86)\cloudflared;C:\Program Files\cloudflared;%PATH%"
)

echo.
echo Look for the link ending in ".trycloudflare.com" below and open it on your phone!
echo Keep this window open while presenting. Press Ctrl+C to stop.
echo.
cloudflared tunnel --url http://localhost:4000
pause
