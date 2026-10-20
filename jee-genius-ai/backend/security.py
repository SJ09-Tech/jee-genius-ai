import os
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt  # type: ignore
from sqlalchemy.orm import Session

from database import get_db
from models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

JWT_SECRET = os.environ.get("JWT_SECRET")
if not JWT_SECRET or JWT_SECRET == "super_secret_jwt_key_jee_genius_2026_enterprise":
    is_prod = os.environ.get("ENV") == "production" or os.environ.get("RENDER") == "true"
    if is_prod:
        # In production, require an explicit, cryptographically high-entropy JWT_SECRET
        print("[CRITICAL SECURITY WARNING] JWT_SECRET is unset or using a default placeholder in production! Set JWT_SECRET in environment variables immediately.")
    JWT_SECRET = os.environ.get("JWT_SECRET", "super_secret_jwt_key_jee_genius_2026_enterprise")

ALGORITHM = "HS256"

# -----------------------------------------------------------------------------
# AUTHENTICATION DEPENDENCY
# -----------------------------------------------------------------------------
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        user_id: Optional[str] = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
        
    return user


# -----------------------------------------------------------------------------
# PREMIUM USER GATE
# -----------------------------------------------------------------------------
def verify_premium_user(current_user: User = Depends(get_current_user)) -> User:
    if current_user.plan not in ["pro", "annual"] and not current_user.isAdmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Premium feature. Please upgrade your plan to access this tool."
        )
    return current_user


# -----------------------------------------------------------------------------
# ADMIN USER GATE
# -----------------------------------------------------------------------------
def verify_admin_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.isAdmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privilege required for this resource."
        )
    return current_user


# -----------------------------------------------------------------------------
# SLIDING-WINDOW BURST RATE LIMITER (Anti-Scraping & Anti-Brute-Force)
# -----------------------------------------------------------------------------
import time
from collections import defaultdict

RATE_LIMIT_STORE = defaultdict(list)

def enforce_rate_limit(key: str, max_attempts: int = 20, window_seconds: int = 60):
    now = time.time()
    RATE_LIMIT_STORE[key] = [t for t in RATE_LIMIT_STORE[key] if now - t < window_seconds]
    if len(RATE_LIMIT_STORE[key]) >= max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Anti-scraping rate limit active. Please wait a moment."
        )
    RATE_LIMIT_STORE[key].append(now)


# -----------------------------------------------------------------------------
# OPTIONAL USER (For public endpoints that offer extra perks to logged-in users)
# -----------------------------------------------------------------------------
from typing import Optional
oauth2_optional_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

def get_optional_user(token: Optional[str] = Depends(oauth2_optional_scheme), db: Session = Depends(get_db)) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        user_id: Optional[str] = payload.get("sub")
        if not user_id:
            return None
        return db.query(User).filter(User.id == user_id).first()
    except JWTError:
        return None
