@echo off
echo Starting Penginapan Application...
echo.

echo Starting Backend Server...
echo Checking and freeing ports if needed...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080') do (
    echo Killing process with PID %%a on port 8080...
    taskkill /F /PID %%a > nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    echo Killing process with PID %%a on port 3001...
    taskkill /F /PID %%a > nul 2>&1
)
start "Backend" cmd /c "cd backend && npm run dev || echo Backend start command failed"
echo Backend server launch command executed.

timeout /t 10 /nobreak > nul
echo Checking database connection...
node backend\check-db.js
if errorlevel 1 (
    echo Database connection failed. Aborting startup.
    pause
    exit /b 1
) else (
    echo Database connection successful.
)

echo Starting Frontend React App...
start "Frontend" cmd /c "cd /d frontend-react && set PORT=8080 && npm start || echo Frontend start command failed"
echo Frontend React app launch command executed.

echo.
echo Both services are starting...
echo Backend: http://localhost:3001
echo Frontend: http://localhost:8080
echo.
echo Press any key to close this window (services will continue running)
pause > nul