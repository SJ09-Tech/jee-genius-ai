"""
Deep Database Inspection Script for Supabase PostgreSQL
Inspects all functions, triggers, custom enums/types, views, sequences, policies, and storage.
"""

from sqlalchemy import text
from database import engine

def inspect_all():
    with engine.connect() as conn:
        print("=== 1. TABLES IN PUBLIC ===")
        tables = conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname = 'public';")).fetchall()
        for t in tables:
            tname = t[0]
            cnt = conn.execute(text(f'SELECT count(*) FROM "{tname}";')).scalar()
            print(f"  Table: {tname:20} (Rows: {cnt})")

        print("\n=== 2. VIEWS IN PUBLIC ===")
        views = conn.execute(text("SELECT table_name FROM information_schema.views WHERE table_schema = 'public';")).fetchall()
        for v in views:
            print("  View:", v[0])

        print("\n=== 3. USER-DEFINED TYPES & ENUMS IN PUBLIC ===")
        types = conn.execute(text("""
            SELECT t.typname, t.typtype 
            FROM pg_type t 
            JOIN pg_namespace n ON t.typnamespace = n.oid 
            WHERE n.nspname = 'public' AND t.typtype IN ('e', 'c', 'd');
        """)).fetchall()
        for typ in types:
            print("  Type:", typ[0], "Kind:", typ[1])

        print("\n=== 4. CUSTOM FUNCTIONS IN PUBLIC ===")
        funcs = conn.execute(text("""
            SELECT proname, prorettype::regtype::text 
            FROM pg_proc 
            JOIN pg_namespace n ON pg_proc.pronamespace = n.oid 
            WHERE n.nspname = 'public';
        """)).fetchall()
        for f in funcs:
            print("  Function:", f[0], "Returns:", f[1])

        print("\n=== 5. TRIGGERS IN PUBLIC ===")
        triggers = conn.execute(text("""
            SELECT trigger_name, event_object_table 
            FROM information_schema.triggers 
            WHERE trigger_schema = 'public';
        """)).fetchall()
        for tr in triggers:
            print("  Trigger:", tr[0], "On table:", tr[1])

        print("\n=== 6. RLS POLICIES IN PUBLIC ===")
        policies = conn.execute(text("SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public';")).fetchall()
        for p in policies:
            print("  Policy:", p[0], "On table:", p[1])

        print("\n=== 7. STORAGE BUCKETS (storage.buckets) ===")
        try:
            buckets = conn.execute(text("SELECT id, name, public FROM storage.buckets;")).fetchall()
            for b in buckets:
                print("  Bucket:", b[0], "Name:", b[1], "Public:", b[2])
        except Exception as e:
            print("  Storage buckets check notice:", e)

        print("\n=== 8. SUPABASE AUTH USERS (auth.users) ===")
        try:
            auth_users = conn.execute(text("SELECT count(*) FROM auth.users;")).scalar()
            print("  Auth users count:", auth_users)
        except Exception as e:
            print("  Auth users check notice:", e)

if __name__ == "__main__":
    inspect_all()
