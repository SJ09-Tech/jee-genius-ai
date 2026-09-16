from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from models import User, Notification, Feedback
from security import get_current_user, verify_admin_user

router = APIRouter(prefix="/api/system", tags=["System"])

class FeedbackCreate(BaseModel):
    comment: str
    rating: Optional[int] = 5
    category: Optional[str] = "general"

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: Optional[str] = "info"
    target: Optional[str] = "all"

@router.get("/notifications")
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Fetches active system alerts, exam announcements, and updates for students."""
    notifs = db.query(Notification).order_by(Notification.createdAt.desc()).limit(10).all()
    if not notifs:
        return {
            "notifications": [
                {
                    "id": "notif_1",
                    "title": "Welcome to JEE Genius AI",
                    "message": "Start with a 15-min diagnostic mock test or practice previous year questions with instant AI hints.",
                    "type": "info",
                    "date": "Today"
                },
                {
                    "id": "notif_2",
                    "title": "JEE Main 2026 Strategy",
                    "message": "NCERT Chemistry and Mechanics modules are recommended for daily practice.",
                    "type": "exam_update",
                    "date": "Today"
                }
            ]
        }
    return {
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "date": str(n.createdAt)
            }
            for n in notifs
        ]
    }


@router.post("/feedback")
def submit_feedback(
    payload: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Allows students to submit feedback, bug reports, and feature requests."""
    fb = Feedback(
        userId=current_user.id,
        rating=payload.rating or 5,
        category=payload.category or "general",
        comment=payload.comment
    )
    db.add(fb)
    db.commit()
    return {"message": "Thank you for your feedback! It helps us build a better platform."}
