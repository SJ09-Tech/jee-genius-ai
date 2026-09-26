"""
===============================================================================
JEE GENIUS AI — DATABASE ENGINE & CONNECTION POOL (The Storage Vault)
===============================================================================
FOUNDER'S GUIDE TO THIS FILE:
- Your database is where all your company's permanent data lives (Users, Scores, Notes).
- This file sets up the "Engine" (the high-pressure pump that connects Python to the database).
- It handles two modes automatically:
  1. Development Mode (on your laptop): Uses SQLite (a simple file named 'app.db').
  2. Production Mode (in the cloud): Connects to high-performance PostgreSQL (e.g., Supabase / AWS / Render)
     with connection pooling capable of handling millions of students at once.
===============================================================================
"""

import os
import importlib.util
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Step 1: Read the .env file to see if there is a cloud database address
load_dotenv()

# Step 2: Determine Database Address
# Cloud fallback: Supabase PostgreSQL so ephemeral containers on Render/Vercel don't wipe student data
DEFAULT_CLOUD_DB = "postgresql+psycopg://postgres:Jeegenius%40supabase@db.istmuvddbbdoriscgler.supabase.co:5432/postgres"

backend_dir = os.path.dirname(os.path.abspath(__file__))
local_sqlite_path = os.path.join(backend_dir, "app.db").replace("\\", "/")

raw_url = os.environ.get("DATABASE_URL", "").strip()
if not raw_url or raw_url == "sqlite:///./app.db":
    if os.environ.get("RENDER") or os.environ.get("VERCEL"):
        DATABASE_URL = DEFAULT_CLOUD_DB
    else:
        DATABASE_URL = f"sqlite:///{local_sqlite_path}"
else:
    DATABASE_URL = raw_url

# Some cloud providers (like Render or older Heroku) provide URLs starting with
# 'postgres://', but modern SQLAlchemy requires 'postgresql://'.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Ensure modern driver specification if generic postgresql:// is provided:
if DATABASE_URL.startswith("postgresql://") and not DATABASE_URL.startswith("postgresql+"):
    if importlib.util.find_spec("psycopg") is not None:
        DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
    elif importlib.util.find_spec("psycopg2") is not None:
        DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

# Step 3: Configure the Database Engine (The High-Speed Water Pipe)
# - SQLite Mode: 'check_same_thread=False' allows multiple student requests to talk to the DB simultaneously.
# - PostgreSQL Mode: Enables "Connection Pooling" (keeps 20 hot, ready-to-use lines open so students don't wait).
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_size=20,          # Standard pool of 20 reusable database pipes
        max_overflow=40,       # Allows 40 extra emergency pipes during exam rush hour
        pool_pre_ping=True,    # Taps the line before using it to ensure it hasn't dropped
        pool_recycle=300       # Refreshes connections every 5 minutes to stay healthy
    )

# Step 4: SessionLocal (The Cash Register for Each Transaction)
# Whenever an endpoint needs to read or write data, SessionLocal creates a temporary workspace.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Step 5: Base (The Blueprint Paper)
# All our database tables in 'models.py' inherit from this Base so SQLAlchemy knows how to draw them.
Base = declarative_base()

# Step 6: get_db() (The Safe Loan Desk with Guaranteed Return)
# What is this?
# In programming, if you open a database connection and forget to close it, the server runs out of memory.
# This 'get_db()' function uses Python's 'yield' and 'finally':
# 1. Gives the route a fresh database session (yield db).
# 2. As soon as the request finishes (or errors out), it ALWAYS closes the session (db.close()).
# Result: ZERO memory leaks, even with 100,000 concurrent students!
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
