"""
=============================================================================
LEARNING PYTHON: main.py
-----------------------------------------------------------------------------
This is the entry point for your entire backend (like your old server/index.js).
It creates the FastAPI app, sets up CORS (so your React frontend can talk to it),
and attaches all the different routers.
=============================================================================
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import the database engine and Base so we can create tables on startup
from database import engine, Base

# Import the routers we created
from routers import auth, ai, payments

# 1. Create all database tables (if they don't exist yet)
# This is like 'sequelize.sync()' in Node.js.
Base.metadata.create_all(bind=engine)

# 2. Initialize the FastAPI Application
app = FastAPI(
    title="JEE Genius AI - Python Edition",
    description="The scalable Python backend for JEE Genius AI",
    version="1.0.0"
)

# 3. Setup CORS (Cross-Origin Resource Sharing)
# This allows your React frontend (usually running on port 5173 or 3000) 
# to make requests to this Python server without getting blocked by the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, change this to your frontend URL!
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Attach the Routers
# This is like `app.use('/api/auth', authRoutes)` in Express.js
app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(payments.router)

# 5. A simple health check route (just to make sure the server is alive)
@app.get("/")
def health_check():
    return {"status": "success", "message": "JEE Genius AI Python Backend is running!"}

# To run this server, you type:
# uvicorn main:app --reload --port 8000
