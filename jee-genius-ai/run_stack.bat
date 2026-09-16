@echo off
echo Starting JEE Genius AI (Monorepo)...
echo ====================================

REM Start the React Frontend
start cmd /k "cd frontend && npm run dev"

REM Start the Python FastAPI backend
cd backend
echo Starting Python Backend on port 8000...
call .venv\Scripts\activate.bat
uvicorn main:app --reload --port 8000
