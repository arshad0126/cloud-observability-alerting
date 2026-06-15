@echo off
echo ===================================================
echo   Starting Instrumented Node App Local Server
echo ===================================================
cd /d "%~dp0"
cd app

if not exist node_modules (
    echo [INFO] node_modules folder not found. Installing dependencies...
    call npm install
)

echo [INFO] Starting Node.js API server...
call npm start
pause
