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

hashed_password = pwd_context.hash("admin@123")
new_admin = models.User(
    name="Sarvajeet Admin",
    email="sarvajeetbendre09@gmail.com",
    passwordHash=hashed_password,
    isAdmin=True,
    plan="annual"
)
db.add(new_admin)
db.commit()
print("Database has been refreshed and Admin user was seeded.")
print("Admin Login: sarvajeetbendre09@gmail.com")
print("Admin Password: admin@123")
db.close()
