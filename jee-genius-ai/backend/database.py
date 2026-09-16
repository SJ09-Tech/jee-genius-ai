import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment variables from .env file
load_dotenv()

# Database URL from environment (e.g. Supabase/PostgreSQL in production)
# Fallback to local SQLite file for seamless local development
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./app.db")

# Fix for some PaaS services returning 'postgres://' instead of 'postgresql://'
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Scalable Engine Configuration:
# - If SQLite: configure check_same_thread=False for async FastAPI concurrency
# - If PostgreSQL/Supabase: enable production connection pooling (pool_size, max_overflow, pool_pre_ping)
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_size=20,          # Standard pool of reusable connections
        max_overflow=40,       # Allow burst connections for millions of concurrent users
        pool_pre_ping=True,    # Test connections before use to prevent stale/dropped connections
        pool_recycle=300       # Recycle connections every 5 minutes
    )

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative Base for ORM models
Base = declarative_base()

# FastAPI Dependency for DB sessions with guaranteed cleanup
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

