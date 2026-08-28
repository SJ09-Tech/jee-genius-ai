"""
=============================================================================
LEARNING PYTHON: security.py
-----------------------------------------------------------------------------
This file is the equivalent of your `verifyToken` middleware in Node.js.
It handles extracting the JWT from the Authorization header, decoding it,
and fetching the current user from the database.
=============================================================================
"""

from fastapi import Depends, HTTPException, status
# fastapi.security handles the "Bearer <token>" header extraction automatically!
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from database import get_db
from models import User

# This tells FastAPI where to look for the token.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

JWT_SECRET = "super_secret_jwt_key_replace_me"
ALGORITHM = "HS256"

# -----------------------------------------------------------------------------
# DEPENDENCIES (Middleware)
# -----------------------------------------------------------------------------
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """
    This function acts like your Node.js `verifyToken` middleware.
    When you add `user = Depends(get_current_user)` to a route, FastAPI will:
    1. Extract the token from the header.
    2. Pass it to this function.
    3. Decode it.
    4. Fetch the user and return it.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Decode the JWT payload
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        # We stored the user's ID in the "sub" field of the JWT
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    # Fetch user from database
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
        
    return user


def verify_premium_user(current_user: User = Depends(get_current_user)):
    """
    This replaces your `wrap_premium2.cjs` logic!
    It ensures the user has paid for the 'pro' or 'annual' plan.
    """
    if current_user.plan not in ["pro", "annual"] and not current_user.isAdmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Premium feature. Please upgrade your plan."
        )
    return current_user
