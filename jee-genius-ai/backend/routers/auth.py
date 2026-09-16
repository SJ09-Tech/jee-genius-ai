from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from typing import Optional, List

from database import get_db
from models import User
from security import get_current_user, verify_admin_user, JWT_SECRET, ALGORITHM

router = APIRouter(prefix="/api/auth", tags=["Auth"])

ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 30  # Token lasts 30 days for better student UX
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# -----------------------------------------------------------------------------
# PYDANTIC SCHEMAS
# -----------------------------------------------------------------------------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdatePlan(BaseModel):
    plan: Optional[str] = None # 'free', 'pro', 'annual'
    isAdmin: Optional[bool] = None

# -----------------------------------------------------------------------------
# HELPER FUNCTIONS
# -----------------------------------------------------------------------------
def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)

def format_user_response(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "plan": user.plan,
        "isAdmin": user.isAdmin,
        "createdAt": str(user.createdAt)
    }

# -----------------------------------------------------------------------------
# ENDPOINTS
# -----------------------------------------------------------------------------

@router.post("/register")
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_pwd = get_password_hash(user_data.password)
    new_user = User(
        name=user_data.name,
        email=user_data.email,
        passwordHash=hashed_pwd,
        plan="free",
        isAdmin=False
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(data={"sub": new_user.id})
    return {
        "token": token,
        "user": format_user_response(new_user)
    }


@router.post("/login")
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_data.email).first()
    if not user or not verify_password(user_data.password, user.passwordHash):
        raise HTTPException(status_code=400, detail="Invalid email or password")
        
    token = create_access_token(data={"sub": user.id})
    return {
        "token": token,
        "user": format_user_response(user)
    }


@router.get("/me")
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Validates session and returns current authenticated user profile."""
    return {"user": format_user_response(current_user)}


# -----------------------------------------------------------------------------
# ADMIN USER MANAGEMENT
# -----------------------------------------------------------------------------
@router.get("/users")
def list_users(
    admin: User = Depends(verify_admin_user), 
    db: Session = Depends(get_db)
):
    users = db.query(User).order_by(User.createdAt.desc()).limit(100).all()
    return {"users": [format_user_response(u) for u in users]}


@router.patch("/users/{user_id}")
def update_user_role_or_plan(
    user_id: str,
    update_data: UserUpdatePlan,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if update_data.plan is not None:
        target_user.plan = update_data.plan
    if update_data.isAdmin is not None:
        target_user.isAdmin = update_data.isAdmin
        
    db.commit()
    db.refresh(target_user)
    return {"message": "User updated successfully", "user": format_user_response(target_user)}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")
        
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    db.delete(target_user)
    db.commit()
    return {"message": "User deleted successfully"}

