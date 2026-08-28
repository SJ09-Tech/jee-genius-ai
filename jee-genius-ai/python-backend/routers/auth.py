"""
=============================================================================
LEARNING PYTHON: routers/auth.py
-----------------------------------------------------------------------------
This file is the exact equivalent of your old 'server/routes/auth.js'.
It handles user registration, login, and generates JWT (JSON Web Tokens).

Key differences from Node.js:
1. In Express, you used `req, res`. In FastAPI, we use "Pydantic Models" 
   (like UserCreate below) to automatically validate the incoming JSON body!
2. Passwords are hashed using 'passlib' instead of 'bcryptjs'.
=============================================================================
"""

from fastapi import APIRouter, Depends, HTTPException, status
# Pydantic is used for Data Validation. It ensures the frontend sends us the right data types.
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
# Passlib handles secure password hashing
from passlib.context import CryptContext
# python-jose handles the JWT generation
from jose import JWTError, jwt
from datetime import datetime, timedelta

# Import our database connection and the User table
from database import get_db
from models import User

# Create a router. This is exactly like `const router = express.Router()`
router = APIRouter(prefix="/api/auth", tags=["Auth"])

# Configuration for JWT (Secret key should be in a .env file in production)
JWT_SECRET = "super_secret_jwt_key_replace_me"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # Token lasts 7 days

# Setup the password hashing context (using bcrypt under the hood)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# -----------------------------------------------------------------------------
# PYDANTIC SCHEMAS (Data Validation)
# -----------------------------------------------------------------------------
class UserCreate(BaseModel):
    """Expects the frontend to send: { name, email, password }"""
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    """Expects the frontend to send: { email, password }"""
    email: EmailStr
    password: str

# -----------------------------------------------------------------------------
# HELPER FUNCTIONS
# -----------------------------------------------------------------------------
def get_password_hash(password: str) -> str:
    """Hashes a plain text password before saving it to the database."""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Checks if the typed password matches the hash in the database."""
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    """Generates a JWT token containing the user's ID."""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    # This is equivalent to jsonwebtoken.sign() in Node.js
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)
    return encoded_jwt

# -----------------------------------------------------------------------------
# ENDPOINTS
# -----------------------------------------------------------------------------

# Equivalent to: router.post('/register', async (req, res) => { ... })
@router.post("/register")
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Registers a new user. 
    'db: Session = Depends(get_db)' automatically opens and closes the DB connection!
    """
    # 1. Check if the email is already taken
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # 2. Hash the password and create the new user
    hashed_pwd = get_password_hash(user_data.password)
    new_user = User(
        name=user_data.name,
        email=user_data.email,
        passwordHash=hashed_pwd
    )
    
    # 3. Save to database
    db.add(new_user)
    db.commit()
    db.refresh(new_user) # Refresh pulls the newly generated ID from the database

    # 4. Generate token and return
    token = create_access_token(data={"sub": new_user.id})
    return {
        "token": token,
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email,
            "plan": new_user.plan,
            "isAdmin": new_user.isAdmin
        }
    }

@router.post("/login")
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Logs in an existing user and returns a token."""
    
    # 1. Find the user by email
    user = db.query(User).filter(User.email == user_data.email).first()
    
    # 2. If user doesn't exist OR password doesn't match, throw error
    if not user or not verify_password(user_data.password, user.passwordHash):
        raise HTTPException(status_code=400, detail="Invalid email or password")
        
    # 3. Generate token and return
    token = create_access_token(data={"sub": user.id})
    return {
        "token": token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "plan": user.plan,
            "isAdmin": user.isAdmin
        }
    }
