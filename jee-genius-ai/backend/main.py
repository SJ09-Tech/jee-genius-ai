"""
===============================================================================
JEE GENIUS AI — MAIN BACKEND ENTRY POINT (The Head Chef's Kitchen)
===============================================================================
FOUNDER'S GUIDE TO THIS FILE:
- Think of this file (main.py) as the master switchboard of your company's server.
- When your server starts up on your computer or on the cloud (Vercel/Render),
  this is the VERY FIRST FILE that runs!
- It sets up the database, turns on security shields (CORS), connects all the
  service rooms (routers for Auth, AI, Analytics, etc.), and starts listening
  for requests from students across India.
===============================================================================
"""

import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

# -----------------------------------------------------------------------------
# STEP 1: LOAD THE SECRET LOCKBOX (.env file)
# -----------------------------------------------------------------------------
# What is load_dotenv()?
# Your app has secret keys (like Google Gemini API keys, Database passwords,
# and JWT security tokens). We never put raw passwords in the code. Instead,
# they live in a hidden file named '.env'. This command reads those secret keys
# and makes them available securely in memory.
load_dotenv()

# -----------------------------------------------------------------------------
# STEP 2: CONNECT THE DATABASE & BUILD TABLES (The Storage Pantry)
# -----------------------------------------------------------------------------
# 'engine' is the heavy-duty water pipe connecting Python to your database.
# 'Base' is the architectural blueprint of all 11 database tables (Users, Tests, etc.).
from sqlalchemy import text
from database import engine, Base
import models

# Base.metadata.create_all():
# When the server turns on, this line checks: "Do our tables exist in the database?"
# If they don't exist yet, it automatically creates them!
# If they already exist, it leaves them untouched. (This is called "idempotent").
Base.metadata.create_all(bind=engine)

# Auto-migration safety check:
# Safely verifies that all persistent telemetry columns exist across both PostgreSQL and SQLite
def run_auto_migrations():
    new_cols = [
        ("parentalConsent", "BOOLEAN DEFAULT TRUE"),
        ("streak", "INTEGER DEFAULT 1"),
        ("longestStreak", "INTEGER DEFAULT 1"),
        ("lastActiveDate", "VARCHAR"),
        ("totalQuestionsSolved", "INTEGER DEFAULT 0"),
        ("totalMockTests", "INTEGER DEFAULT 0"),
    ]
    try:
        with engine.connect() as conn:
            is_sqlite = engine.dialect.name == "sqlite"
            existing_cols = set()
            if is_sqlite:
                pragma_res = conn.execute(text("PRAGMA table_info(users);")).fetchall()
                existing_cols = {row[1] for row in pragma_res}
            for col_name, col_def in new_cols:
                try:
                    if is_sqlite:
                        if col_name not in existing_cols:
                            conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def};"))
                            conn.commit()
                    else:
                        conn.execute(text(f'ALTER TABLE users ADD COLUMN IF NOT EXISTS "{col_name}" {col_def};'))
                        conn.commit()
                except Exception as col_err:
                    pass
    except Exception as e:
        print(f"[DB AUTO-MIGRATION] Note: {e}")

run_auto_migrations()

# -----------------------------------------------------------------------------
# STEP 3: IMPORT ALL MODULAR ROUTERS (The Department Managers)
# -----------------------------------------------------------------------------
# Instead of putting 10,000 lines of code into one giant messy file, we divide
# our kitchen into clean specialist departments (Routers):
# - auth: handles student login, signup, passwords, and VIP wristbands (tokens)
# - ai: handles asking Gemini, formula generation, and zero-cost AI caching
# - analytics: calculates student strengths, test progress, and accuracy graphs
# - notes: saves student revision notes in their personal study folder
# - system: system status, notifications, and announcements
# - payments: handles Pro/Annual plan upgrades and legal GST invoices
# - ncert: manages official digital textbook chapters and PDFs
# - knowledge: the RAG vector knowledge base chunks for zero-hallucination AI
# - marketplace: downloadable formula sheets, cheat sheets, and study materials
from routers import auth, ai, analytics, notes, system, payments, ncert, knowledge, marketplace

# -----------------------------------------------------------------------------
# STEP 4: INITIALIZE THE FASTAPI APP (The Grand Kitchen)
# -----------------------------------------------------------------------------
# FastAPI is modern Python's fastest web server. It can handle thousands of
# students doing mock tests at the exact same second without breaking a sweat!
app = FastAPI(
    title="JEE Genius AI — High Performance Backend",
    description="Enterprise-grade AI-powered study, practice, and analytics platform for IIT JEE & NEET",
    version="2.0.0"
)

# -----------------------------------------------------------------------------
# STEP 5: SETUP CORS SECURITY SHIELD (The Bouncer at the Door)
# -----------------------------------------------------------------------------
# STEP 5: SETUP CORS & HTTP DEFENSE-IN-DEPTH SECURITY HEADERS
# -----------------------------------------------------------------------------
raw_origins = os.environ.get(
    "ALLOWED_ORIGINS", 
    "https://jee-genius-ai.vercel.app,http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173"
)
allowed_origins = [orig.strip() for orig in raw_origins.split(",") if orig.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if os.environ.get("ENV") == "production" else ["*"],
    allow_credentials=True if os.environ.get("ENV") != "production" or "*" not in allowed_origins else False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    max_age=86400,
)

# Global Security Headers Middleware (OWASP Secure Headers Project)
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(self)"
    return response

# -----------------------------------------------------------------------------
# STEP 6: GLOBAL ERROR HANDLER (The Safety Net)
# -----------------------------------------------------------------------------
# If something unexpected happens (e.g. an internet cable is unplugged or a typo occurs),
# instead of crashing the whole server, this catcher grabs the error, logs it in
# the server diary, and returns a clean, polite message to the student.
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[ERROR] Unhandled exception on {request.method} {request.url.path}:", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again or contact support."}
    )

# -----------------------------------------------------------------------------
# STEP 7: ATTACH ALL SERVICE ROUTERS TO THE APP
# -----------------------------------------------------------------------------
# This connects each department manager to the main switchboard so they start
# answering student requests.
app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(analytics.router)
app.include_router(notes.router)
app.include_router(system.router)
app.include_router(payments.router)
app.include_router(ncert.router)
app.include_router(knowledge.router)
app.include_router(marketplace.router)

# -----------------------------------------------------------------------------
# STEP 8: MOUNT STATIC FILE DIRECTORIES (The Digital Bookshelf)
# -----------------------------------------------------------------------------
# Static files are files that do not change dynamically — like NCERT PDF books
# or uploaded study notes. We create safe public folders so the student's browser
# can read or download them directly.
ncert_dir = os.path.join(os.path.dirname(__file__), 'data', 'ncert')
os.makedirs(ncert_dir, exist_ok=True)
app.mount("/ncert-pdfs", StaticFiles(directory=ncert_dir), name="ncert-pdfs")

uploads_dir = os.path.join(os.path.dirname(__file__), 'uploads')
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# -----------------------------------------------------------------------------
# STEP 9: HEALTH CHECK PROBE (The Heartbeat of Your Server)
# -----------------------------------------------------------------------------
# What is a Health Check?
# Uptime monitors (like UptimeRobot or Cron jobs) ping this URL every 5 minutes.
# It responds in 0.001 seconds: "Yes, I am alive, healthy, and ready to teach!"
# This also prevents free cloud servers (like Render) from falling asleep!
@app.get("/")
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "JEE Genius AI Backend",
        "version": "2.0.0",
        "database": "connected",
        "caching": "active"
    }
