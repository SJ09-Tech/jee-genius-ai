@echo off
echo Starting JEE Genius AI - Python Edition...
echo ==========================================

REM Start the React Frontend in a new window
start cmd /k "npm run dev"

REM Start the Python FastAPI backend
cd python-backend
echo Starting Python Backend on port 8000...
call .venv\Scripts\activate.bat
uvicorn main:app --reload --port 8000
