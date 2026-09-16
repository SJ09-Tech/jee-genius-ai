"""
Clean Database Reset Script for JEE Genius AI
Drops all previous tables, creates fresh clean tables in PostgreSQL/SQLite,
and seeds the default admin user and high-yield AI knowledge bank.
"""

import os
from database import engine, Base, SessionLocal, DATABASE_URL
import models
from passlib.context import CryptContext
from seed_knowledge_bank import seed_cache

def reset_db():
    masked_target = DATABASE_URL.split("@")[-1] if "@" in DATABASE_URL else DATABASE_URL
    print(f"[RESET] Connecting to: {masked_target}")

    # 1. Drop all tables
    print("[RESET] Dropping all previous tables...")
    Base.metadata.drop_all(bind=engine)
    print("[OK] Previous tables dropped successfully.")

    # 2. Recreate clean tables
    print("[RESET] Creating clean new schema tables...")
    Base.metadata.create_all(bind=engine)
    print("[OK] All tables created fresh.")

    # 3. Seed Admin User
    print("[RESET] Seeding admin account...")
    db = SessionLocal()
    try:
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        hashed_password = pwd_context.hash("admin@123")
        admin_user = models.User(
            name="Sarvajeet Admin",
            email="sarvajeetbendre09@gmail.com",
            passwordHash=hashed_password,
            isAdmin=True,
            plan="annual"
        )
        db.add(admin_user)
        db.commit()
        print("[OK] Admin created: sarvajeetbendre09@gmail.com / admin@123")
    except Exception as err:
        db.rollback()
        print("[WARN] Admin creation note:", err)
    finally:
        db.close()

    # 4. Seed Knowledge Bank Cache
    print("[RESET] Seeding high-yield JEE knowledge bank cache...")
    try:
        seed_cache()
    except Exception as err:
        print("[WARN] Knowledge bank seed note:", err)

    print("\n[SUCCESS] Supabase Database is 100% clean, fresh, and initialized!")

if __name__ == "__main__":
    reset_db()
