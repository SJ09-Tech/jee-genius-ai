import os
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from database import get_db
from models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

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
        user_id: str = payload.get("sub")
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

