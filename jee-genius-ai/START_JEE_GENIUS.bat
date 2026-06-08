@echo off
echo ========================================================
echo        STARTING JEE GENIUS AI - COMPLETE SYSTEM
echo ========================================================
echo.

echo [1] Starting Backend Server...
start "Backend Server" cmd /c "cd server && npm start"

echo [2] Starting Frontend and GitHub Auto-Sync...
start "Frontend & AutoSync" cmd /c "npm run dev"

echo.
echo All services have been launched in separate windows!
echo - The Backend is running on port 5000
echo - The Frontend is running on port 5173
echo - The GitHub Auto-Sync is checking for changes every 5 minutes
echo.
echo You can now open your browser and go to:
echo http://localhost:5173
echo.
pause
