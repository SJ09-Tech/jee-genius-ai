"""
=============================================================================
LEARNING PYTHON: database.py
-----------------------------------------------------------------------------
This file is responsible for setting up the connection to our database.
In Node.js, you used 'Sequelize' to talk to the database.
In Python, the most popular tool for this is called 'SQLAlchemy'.

Think of SQLAlchemy as a translator: it takes your Python code and translates
it into SQL commands so that the database understands what you want to do.
=============================================================================
"""

# Step 1: Import the tools we need from SQLAlchemy
# create_engine: This establishes the actual connection to the database file.
from sqlalchemy import create_engine
# sessionmaker: A "Session" is a temporary workspace for your database. 
# You add data to the session, and when you are ready, you "commit" it to save it permanently.
from sqlalchemy.orm import sessionmaker
# declarative_base: This creates a parent class that all our database tables will inherit from.
from sqlalchemy.orm import declarative_base

# Step 2: Define where the database is located.
# We are using SQLite, which saves all data into a single file named 'app.db'.
# This is the exact same concept as your old 'database.sqlite' in Node.js.
DATABASE_URL = "sqlite:///./app.db"

# Step 3: Create the Engine
# 'check_same_thread': False is a special setting required ONLY for SQLite in FastAPI.
# It allows multiple parts of our fast, asynchronous app to talk to the same database file at once.
engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False}
)

# Step 4: Create a Session Factory
# Whenever we need to talk to the database, we will call SessionLocal() to get a fresh workspace.
# autocommit=False: Means we have to manually tell the database when to save our changes (db.commit()).
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Step 5: Create the Base Model
# Every table we create in models.py will use this 'Base' class so SQLAlchemy knows they are database tables.
Base = declarative_base()

# Step 6: Create a Dependency Function (Very Important in FastAPI!)
# In FastAPI, we use "Dependencies" to share resources.
# When a user hits a route (like logging in), FastAPI will call this function.
# It opens a database session, gives it to the route, and when the route is finished, it automatically closes the session (the 'finally' block).
def get_db():
    db = SessionLocal()
    try:
        yield db # 'yield' hands the session to the route
    finally:
        db.close() # Always close the connection to prevent memory leaks!
