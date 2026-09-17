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

from sqlalchemy import func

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

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    new_password: str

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
@router.post("/signup")
def register_or_signup(user_data: UserCreate, db: Session = Depends(get_db)):
    clean_email = user_data.email.strip().lower()
    clean_name = user_data.name.strip()
    
    if len(clean_name) < 2:
        raise HTTPException(status_code=400, detail="Name must be at least 2 characters")
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    existing_user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please log in.")

    hashed_pwd = get_password_hash(user_data.password)
    new_user = User(
        name=clean_name,
        email=clean_email,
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
        "user": format_user_response(new_user),
        "message": "Account created successfully! Welcome to JEE Genius AI."
    }


@router.post("/login")
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    clean_email = user_data.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if not user:
        raise HTTPException(status_code=400, detail="No account found with this email. Please sign up first.")
    if not verify_password(user_data.password, user.passwordHash):
        raise HTTPException(status_code=400, detail="Incorrect password. Please try again.")
        
    token = create_access_token(data={"sub": user.id})
    return {
        "token": token,
        "user": format_user_response(user)
    }


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if not user:
        # Don't leak user existence in generic recovery, but provide helpful feedback
        raise HTTPException(status_code=404, detail="No account found with this email address.")
    
    # In self-contained mode, generate a temporary reset token
    reset_token = create_access_token(data={"sub": user.id, "purpose": "reset"})
    return {
        "message": "Password reset instructions generated.",
        "resetToken": reset_token,
        "email": clean_email
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
        
    user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")
        
    user.passwordHash = get_password_hash(payload.new_password)
    db.commit()
    db.refresh(user)
    return {"message": "Password updated successfully. You can now log in with your new password."}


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

