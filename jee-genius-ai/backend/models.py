import uuid
from sqlalchemy import Column, String, Boolean, DateTime, Integer, Float, Text, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

# -----------------------------------------------------------------------------
# 1. USER MODEL
# -----------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    passwordHash = Column(String, nullable=False)
    
    # Subscription / Role Tracking
    plan = Column(String, default="free", index=True) # 'free', 'pro', 'annual'
    isAdmin = Column(Boolean, default=False)
    parentalConsent = Column(Boolean, default=True) # Under-18 parental/guardian consent verification
    createdAt = Column(DateTime, server_default=func.now())
    
    # Relationships with cascade deletion
    mock_scores = relationship("MockTestScore", back_populates="user", cascade="all, delete-orphan")
    pyq_attempts = relationship("PYQAttempt", back_populates="user", cascade="all, delete-orphan")
    notes = relationship("Note", back_populates="user", cascade="all, delete-orphan")
    feedback = relationship("Feedback", back_populates="user", cascade="all, delete-orphan")
    ai_queries = relationship("AIQueryLog", back_populates="user", cascade="all, delete-orphan")
    invoices = relationship("GSTInvoice", back_populates="user", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# 2. MOCK TEST SCORE MODEL
# -----------------------------------------------------------------------------
class MockTestScore(Base):
    __tablename__ = "mock_test_scores"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String, nullable=False, index=True) # "Physics", "Chemistry", "Mathematics", "Full Mock"
    chapter = Column(String, nullable=False)
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    accuracy = Column(Float, nullable=True)
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="mock_scores")


# -----------------------------------------------------------------------------
# 3. PYQ ATTEMPT MODEL (For Weak Topic & Chapter Breakdown)
# -----------------------------------------------------------------------------
class PYQAttempt(Base):
    __tablename__ = "pyq_attempts"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String, nullable=False, index=True)
    chapter = Column(String, nullable=False, index=True)
    questionId = Column(String, nullable=True)
    isCorrect = Column(Boolean, nullable=False)
    timeSpentSeconds = Column(Integer, default=0)
    createdAt = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="pyq_attempts")


# -----------------------------------------------------------------------------
# 4. STUDENT NOTES MODEL (MyNotes page)
# -----------------------------------------------------------------------------
class Note(Base):
    __tablename__ = "notes"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, default="")
    subject = Column(String, default="General", index=True)
    tags = Column(String, default="") # Comma-separated tags
    isPinned = Column(Boolean, default=False)
    createdAt = Column(DateTime, server_default=func.now(), index=True)
    updatedAt = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="notes")


# -----------------------------------------------------------------------------
# 5. USER FEEDBACK MODEL
# -----------------------------------------------------------------------------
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
# 6. SYSTEM NOTIFICATIONS
# -----------------------------------------------------------------------------
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, default="info") # 'info', 'warning', 'exam_update', 'promo'
    target = Column(String, default="all") # 'all', 'pro', 'free'
    createdAt = Column(DateTime, server_default=func.now(), index=True)


# -----------------------------------------------------------------------------
# 7. DOCUMENT CHUNKS (For NCERT & Vector Search)
# -----------------------------------------------------------------------------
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
# 8. GLOBAL SHARED AI CACHE (Zero API Cost Scaling)
# -----------------------------------------------------------------------------
class AICache(Base):
    __tablename__ = "ai_cache"

    id = Column(String, primary_key=True, default=generate_uuid)
    query_hash = Column(String, unique=True, nullable=False, index=True) # SHA-256 hash of (type + prompt)
    prompt = Column(Text, nullable=False)
    response = Column(Text, nullable=False)
    type = Column(String, default="general", index=True) # 'formula', 'notes', 'mindmap', 'tutor', 'pyq'
    hit_count = Column(Integer, default=1) # Tracks tokens/API calls saved
    createdAt = Column(DateTime, server_default=func.now(), index=True)
    updatedAt = Column(DateTime, server_default=func.now(), onupdate=func.now())


# -----------------------------------------------------------------------------
# 9. AI QUERY LOGS (For Daily Quota & Analytics Tracking)
# -----------------------------------------------------------------------------
class AIQueryLog(Base):
    __tablename__ = "ai_query_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    mode = Column(String, default="tutor")
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="ai_queries")



# -----------------------------------------------------------------------------
# 10. MARKETPLACE STUDY MATERIALS & PDFS (Library & Admin Panel)
# -----------------------------------------------------------------------------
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
# 11. GST TAX INVOICES (SAC 998434 - Online Education & Test Prep)
# -----------------------------------------------------------------------------
class GSTInvoice(Base):
    __tablename__ = "gst_invoices"

    id = Column(String, primary_key=True, default=generate_uuid)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    invoiceNumber = Column(String, unique=True, nullable=False, index=True)
    plan = Column(String, nullable=False) # 'pro' or 'annual'
    amount = Column(Float, nullable=False) # In INR
    baseAmount = Column(Float, nullable=False) # Base price excluding 18% GST
    cgst = Column(Float, nullable=False) # 9% CGST
    sgst = Column(Float, nullable=False) # 9% SGST
    sacCode = Column(String, default="998434") # Online Education Services
    paymentId = Column(String, nullable=True) # Razorpay Payment ID
    createdAt = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="invoices")




