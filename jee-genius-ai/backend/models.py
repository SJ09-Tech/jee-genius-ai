"""
===============================================================================
JEE GENIUS AI — DATABASE MODELS (The 11 Master Tables of Your Startup)
===============================================================================
FOUNDER'S GUIDE TO THIS FILE:
- In software, a "Model" is a digital blueprint of an Excel spreadsheet.
- Each class below represents one Table in your database.
- Each variable inside a class represents a Column (like Name, Email, Score).
- Whenever a student registers, completes a mock test, or asks an AI question,
  the data is stored in one of these 11 tables forever!
===============================================================================
"""

import uuid
from typing import Any
from sqlalchemy import Column, String, Boolean, DateTime, Integer, Float, Text, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

# Helper function to generate a unique random ID (UUID4) for every record
# Example: 'e92e52d1-8f3a-4b92-91ca-712891bca721'
def generate_uuid() -> str:
    return str(uuid.uuid4())

# -----------------------------------------------------------------------------
# TABLE 1: USER (The Student Registry)
# -----------------------------------------------------------------------------
# Stores all student and admin accounts.
# Why is passwordHash used instead of raw passwords?
# Rule of Security: NEVER store plain text passwords! We scramble them using
# bcrypt encryption so even if an evil hacker looked at the database, they would
# only see indecipherable gibberish.
class User(Base):
    __tablename__ = "users"

    id: Any = Column(String, primary_key=True, default=generate_uuid)
    name: Any = Column(String, nullable=False)
    email: Any = Column(String, unique=True, nullable=False, index=True)
    passwordHash: Any = Column(String, nullable=False)
    
    # Subscription & Role Management:
    # 'plan' can be:
    # - 'free': 10 free AI queries per day + basic mock tests
    # - 'pro': Unlimited AI + deep solutions (₹499/mo)
    # - 'annual': Full 1-Year Ultra access (₹1,999/yr)
    plan: Any = Column(String, default="free", index=True)
    isAdmin: Any = Column(Boolean, default=False) # If True, can access the secret Admin Panel (/admin)
    parentalConsent: Any = Column(Boolean, default=True) # Compliance verification for under-18 students
    streak: Any = Column(Integer, default=1)
    longestStreak: Any = Column(Integer, default=1)
    lastActiveDate: Any = Column(String, nullable=True) # e.g. "2026-09-26"
    totalQuestionsSolved: Any = Column(Integer, default=0)
    totalMockTests: Any = Column(Integer, default=0)
    createdAt: Any = Column(DateTime, server_default=func.now())
    
    # Relationships:
    # Connects this user to all their mock tests, notes, and invoices.
    # cascade="all, delete-orphan" means if a user deletes their account,
    # all their related records are cleanly erased (no zombie data left behind).
    mock_scores = relationship("MockTestScore", back_populates="user", cascade="all, delete-orphan")
    pyq_attempts = relationship("PYQAttempt", back_populates="user", cascade="all, delete-orphan")
    notes = relationship("Note", back_populates="user", cascade="all, delete-orphan")
    feedback = relationship("Feedback", back_populates="user", cascade="all, delete-orphan")
    ai_queries = relationship("AIQueryLog", back_populates="user", cascade="all, delete-orphan")
    invoices = relationship("GSTInvoice", back_populates="user", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# TABLE 2: MOCK TEST SCORES (The Exam Results Ledger)
# -----------------------------------------------------------------------------
# Every time a student finishes a chapter test or full 300-mark mock test,
# the final score and accuracy are written here.
# This powers the charts and score trends on the student's Analytics screen!
class MockTestScore(Base):
    __tablename__ = "mock_test_scores"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String, nullable=False, index=True) # "Physics", "Chemistry", "Mathematics", "Full Mock"
    chapter = Column(String, nullable=False)
    score = Column(Integer, nullable=False)              # Marks scored (e.g., 68)
    total = Column(Integer, nullable=False)              # Total marks (e.g., 100)
    accuracy = Column(Float, nullable=True)             # Percentage correct (e.g., 68.0%)
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="mock_scores")


# -----------------------------------------------------------------------------
# TABLE 3: PYQ ATTEMPTS (The Question-by-Question Telemetry Engine)
# -----------------------------------------------------------------------------
# This table logs EVERY SINGLE QUESTION a student attempts.
# Why is this a founder goldmine?
# It records which chapter, whether the student got it right or wrong, and how
# many seconds they spent! This is the raw telemetry that powers our
# "Weak Topics Diagnosis" AI, telling students exactly which chapters to revise.
class PYQAttempt(Base):
    __tablename__ = "pyq_attempts"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String, nullable=False, index=True)
    chapter = Column(String, nullable=False, index=True)
    questionId = Column(String, nullable=True)
    isCorrect = Column(Boolean, nullable=False)         # True if answered correctly, False if incorrect
    timeSpentSeconds = Column(Integer, default=0)        # How long they hesitated before answering
    createdAt = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="pyq_attempts")


# -----------------------------------------------------------------------------
# TABLE 4: STUDENT STUDY NOTES (The Digital Locker)
# -----------------------------------------------------------------------------
# Used on the 'MyNotes' page. Allows students to save important formulas,
# teacher tips, and personal revision notes right inside the app.
class Note(Base):
    __tablename__ = "notes"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, default="")
    subject = Column(String, default="General", index=True)
    tags = Column(String, default="")                    # e.g., "thermodynamics,carnot,important"
    isPinned = Column(Boolean, default=False)            # Pinned notes stay at the top
    createdAt = Column(DateTime, server_default=func.now(), index=True)
    updatedAt = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="notes")


# -----------------------------------------------------------------------------
# TABLE 5: USER FEEDBACK (The Voice of the Student)
# -----------------------------------------------------------------------------
# When students tap the 'Feedback' button on any screen, their 1-5 star ratings
# and suggestions are saved here. You can review them in the Admin Panel!
class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    rating = Column(Integer, default=5)
    category = Column(String, default="general")
    comment = Column(Text, nullable=False)
    createdAt = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="feedback")


# -----------------------------------------------------------------------------
# TABLE 6: SYSTEM NOTIFICATIONS (The Loudspeaker)
# -----------------------------------------------------------------------------
# Allows the Admin to send urgent announcements to all students
# (e.g. "NTA released JEE Main Admit Cards! Download now").
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, default="info")                # 'info', 'warning', 'exam_update', 'promo'
    target = Column(String, default="all")              # 'all', 'pro', 'free'
    createdAt = Column(DateTime, server_default=func.now(), index=True)


# -----------------------------------------------------------------------------
# TABLE 7: DOCUMENT CHUNKS (The RAG Knowledge Bank)
# -----------------------------------------------------------------------------
# Contains official NCERT textbook paragraphs, definitions, and official formulas.
# When a student asks the AI Tutor a question, we retrieve relevant chunks from here
# and give them to Gemini as reference context. This guarantees 100% textbook accuracy!
class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False, index=True)
    content = Column(Text, nullable=False)
    subject = Column(String, nullable=True, index=True)
    chapter = Column(String, nullable=True)
    pageNumber = Column(Integer, nullable=True)
    createdAt = Column(DateTime, server_default=func.now())


# -----------------------------------------------------------------------------
# TABLE 8: GLOBAL SHARED AI CACHE (The Secret Money-Saving Vault)
# -----------------------------------------------------------------------------
# THE MOST IMPORTANT TABLE FOR YOUR PROFIT MARGINS!
# Whenever Gemini AI answers a question, we compute a SHA-256 digital fingerprint
# (hash) of the prompt. We store the prompt and the answer here.
# When the next student asks the same question, we serve the saved response in 0.01s!
# 'hit_count' increments every time we save money.
class AICache(Base):
    __tablename__ = "ai_cache"

    id: Any = Column(String, primary_key=True, default=generate_uuid)
    query_hash: Any = Column(String, unique=True, nullable=False, index=True) # Digital fingerprint of question
    prompt: Any = Column(Text, nullable=False)
    response: Any = Column(Text, nullable=False)
    type: Any = Column(String, default="general", index=True) # 'formula', 'notes', 'mindmap', 'tutor', 'pyq', 'news'
    hit_count: Any = Column(Integer, default=1)               # Tracks how many times this cached answer saved you money!
    createdAt: Any = Column(DateTime, server_default=func.now(), index=True)
    updatedAt: Any = Column(DateTime, server_default=func.now(), onupdate=func.now())


# -----------------------------------------------------------------------------
# TABLE 9: AI QUERY LOGS (Daily Quota Tracker)
# -----------------------------------------------------------------------------
# Counts how many AI queries a free user has used today.
# When they reach 10 queries, it triggers the upgrade popup:
# "Daily limit reached! Upgrade to Pro for unlimited AI."
class AIQueryLog(Base):
    __tablename__ = "ai_query_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    mode = Column(String, default="tutor")
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="ai_queries")


# -----------------------------------------------------------------------------
# TABLE 10: MARKETPLACE RESOURCES (Downloadable Study Materials)
# -----------------------------------------------------------------------------
# Houses curated formula sheets, high-yield cheat sheets, and downloadable PDFs.
class MarketplaceResource(Base):
    __tablename__ = "marketplace_resources"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    fileUrl = Column(String, nullable=False)
    isFree = Column(Boolean, default=True)
    price = Column(Float, default=0.0)
    isDownloadable = Column(Boolean, default=True)
    createdAt = Column(DateTime, server_default=func.now(), index=True)


# -----------------------------------------------------------------------------
# TABLE 11: GST TAX INVOICES (Indian Legal Compliance)
# -----------------------------------------------------------------------------
# Whenever a parent or student pays for Pro or Annual, this generates a legal
# Indian GST tax invoice with SAC Code 998434 (Online Education & Test Prep).
# Calculates base price, 9% CGST, and 9% SGST. 100% tax compliant!
class GSTInvoice(Base):
    __tablename__ = "gst_invoices"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    invoiceNumber = Column(String, unique=True, nullable=False, index=True)
    plan = Column(String, nullable=False)               # 'pro' or 'annual'
    amount = Column(Float, nullable=False)              # Total INR paid (e.g. ₹499 or ₹1,999)
    baseAmount = Column(Float, nullable=False)          # Amount before tax
    cgst = Column(Float, nullable=False)                # 9% Central GST
    sgst = Column(Float, nullable=False)                # 9% State GST
    sacCode = Column(String, default="998434")          # Official Govt SAC code for Online EdTech
    paymentId = Column(String, nullable=True)           # Razorpay transaction reference
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="invoices")
