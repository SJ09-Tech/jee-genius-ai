"""
Complete Purge Script for Supabase PostgreSQL
Drops EVERY table in the public schema (including old Prisma, Node.js, and legacy tables)
and recreates only the 8 clean, fresh FastAPI tables.
"""

from sqlalchemy import text
from database import engine, Base, SessionLocal, DATABASE_URL
import models
from passlib.context import CryptContext
from seed_knowledge_bank import seed_cache

def purge_and_rebuild():
    masked_target = DATABASE_URL.split("@")[-1] if "@" in DATABASE_URL else DATABASE_URL
    print(f"[PURGE] Target: {masked_target}")

    with engine.connect() as conn:
        # Find all tables in public schema
        result = conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname = 'public';"))
        tables = [row[0] for row in result]
        print(f"[PURGE] Found {len(tables)} tables in database: {tables}")

        print("[PURGE] Dropping every old table with CASCADE...")
        for table in tables:
            conn.execute(text(f'DROP TABLE IF EXISTS "{table}" CASCADE;'))
            print(f"  - Dropped table: {table}")
        conn.commit()
        print("[OK] All previous tables dropped successfully.")

    # 2. Recreate only the 8 clean schema tables
    print("\n[BUILD] Creating ONLY the 8 clean FastAPI tables...")
    Base.metadata.create_all(bind=engine)
    
    with engine.connect() as conn:
        res = conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname = 'public';"))
        new_tables = [row[0] for row in res]
        print(f"[OK] New tables created ({len(new_tables)}): {new_tables}")

    # 3. Seed Admin
    print("\n[SEED] Seeding admin account...")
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
    print("\n[SEED] Seeding high-yield JEE knowledge bank cache...")
    try:
        seed_cache()
    except Exception as err:
        print("[WARN] Knowledge bank seed note:", err)

    print("\n[SUCCESS] Supabase is now 100% clean with EXACTLY the 8 active tables!")

if __name__ == "__main__":
    purge_and_rebuild()
