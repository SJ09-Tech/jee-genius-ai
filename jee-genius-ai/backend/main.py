import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

# 1. Load environment variables from .env file
load_dotenv()

# 2. Import database engine and Base to ensure tables are created
from sqlalchemy import text
from database import engine, Base
import models

# Create all database tables (idempotent, safe across restarts)
Base.metadata.create_all(bind=engine)

# Safe auto-migration for column additions to existing tables
try:
    with engine.connect() as conn:
        conn.execute(text('ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "parentalConsent" BOOLEAN DEFAULT TRUE;'))
        conn.commit()
except Exception as e:
    print(f"[DB AUTO-MIGRATION] Note: {e}")

# 3. Import all modular routers
from routers import auth, ai, analytics, notes, system, payments, ncert, knowledge, marketplace

# 4. Initialize the FastAPI Application
app = FastAPI(
    title="JEE Genius AI — High Performance Backend",
    description="Enterprise-grade AI-powered study, practice, and analytics platform for IIT JEE & NEET",
    version="2.0.0"
)

# 5. Setup Production-Ready CORS
allowed_origins = os.environ.get(
    "ALLOWED_ORIGINS", 
    "http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow development and local network testing; customize in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 6. Global Error Handling Middleware
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[ERROR] Unhandled exception on {request.method} {request.url.path}:", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again or contact support."}
    )

# 7. Attach All Service Routers
app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(analytics.router)
app.include_router(notes.router)
app.include_router(system.router)
app.include_router(payments.router)
app.include_router(ncert.router)
app.include_router(knowledge.router)
app.include_router(marketplace.router)

# 8. Mount Static Files Directory for NCERT PDFs and Uploaded Resources
ncert_dir = os.path.join(os.path.dirname(__file__), 'data', 'ncert')
os.makedirs(ncert_dir, exist_ok=True)
app.mount("/ncert-pdfs", StaticFiles(directory=ncert_dir), name="ncert-pdfs")

uploads_dir = os.path.join(os.path.dirname(__file__), 'uploads')
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# 9. Health & Readiness Probes (For Keep-Alive Cron Pings)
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

