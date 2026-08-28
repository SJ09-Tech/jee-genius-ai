from database import engine, Base
from sqlalchemy.orm import Session
from database import SessionLocal
import models
from passlib.context import CryptContext

# Recreate the tables
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

# Seed an admin user
db = SessionLocal()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

hashed_password = pwd_context.hash("admin123")
new_admin = models.User(
    name="Admin User",
    email="admin@jeegenius.com",
    passwordHash=hashed_password,
    isAdmin=True,
    plan="annual"
)
db.add(new_admin)
db.commit()
print("Database has been completely cleared, refreshed, and an Admin user was seeded.")
print("Admin Login: admin@jeegenius.com")
print("Admin Password: admin123")
db.close()
