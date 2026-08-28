"""
=============================================================================
LEARNING PYTHON: models.py
-----------------------------------------------------------------------------
This file defines the exact structure of your database tables.
In Node.js, you did this using `sequelize.define(...)`.
In Python SQLAlchemy, you do this by creating Python Classes that inherit 
from the 'Base' class we made in database.py.

Whenever you create an instance of one of these classes (e.g. user = User()), 
you are creating a new row in that database table!
=============================================================================
"""

import uuid
from sqlalchemy import Column, String, Boolean, DateTime, Integer, Float, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

def generate_uuid() -> str:
    """
    Helper function to generate a random unique ID for our database rows.
    In Python, 'uuid' is a built-in library for this.
    Returns something like: '550e8400-e29b-41d4-a716-446655440000'
    """
    return str(uuid.uuid4())

# -----------------------------------------------------------------------------
# 1. THE USER TABLE
# -----------------------------------------------------------------------------
class User(Base):
    # __tablename__ is a special variable that tells SQLAlchemy the name of the table in SQL.
    __tablename__ = "users"

    # Define the columns (fields) of the table.
    # primary_key=True means this is the unique identifier for the row.
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    # unique=True prevents two users from signing up with the same email.
    email = Column(String, unique=True, nullable=False)
    passwordHash = Column(String, nullable=False)
    
    # Revenue/Subscription tracking columns
    plan = Column(String, default="free") # Can be 'free', 'pro', or 'annual'
    isAdmin = Column(Boolean, default=False)
    
    # server_default=func.now() automatically sets the timestamp when a row is created.
    createdAt = Column(DateTime, server_default=func.now())
    
    # Relationships
    # This allows us to easily fetch all mock test scores for a user.
    # If we delete a User, cascade="all, delete-orphan" will automatically delete their scores too!
    mock_scores = relationship("MockTestScore", back_populates="user", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# 2. THE MOCK TEST SCORE TABLE
# -----------------------------------------------------------------------------
class MockTestScore(Base):
    __tablename__ = "mock_test_scores"

    id = Column(String, primary_key=True, default=generate_uuid)
    
    # ForeignKey creates a link to the 'users' table.
    # It says: "The userId in this row MUST match an id in the users table."
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    subject = Column(String, nullable=False) # e.g. "Physics"
    chapter = Column(String, nullable=False) # e.g. "Kinematics"
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    accuracy = Column(Float, nullable=True)
    
    createdAt = Column(DateTime, server_default=func.now())

    # This creates the reverse link back to the User table.
    user = relationship("User", back_populates="mock_scores")
