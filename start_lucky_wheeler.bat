@echo off
title Anchor Lucky Wheeler Platform
cd /d "%~dp0"

echo ========================================================
echo        ANCHOR LUCKY WHEELER - PROMOTION STATION
echo ========================================================
echo.

:: Check if node_modules exists
if not exist "node_modules\" (
    echo [INFO] First-time setup detected. Installing dependencies...
    call npm install
    echo.
)

:: Check if dist/ build exists
if not exist "dist\" (
    echo [INFO] Building production assets...
    call npm run build
    echo.
)

:: Open the browser to the game after 2 seconds
start "" powershell -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:5000'"

:: Start the Node.js server
echo [SUCCESS] Lucky Wheeler Server is starting on http://localhost:5000
echo [INFO] Close this window when you want to stop the application.
echo.
node server/index.js

pause
