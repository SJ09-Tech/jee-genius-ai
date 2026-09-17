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


@router.get("/feedback")
def get_all_feedback(
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to list all student feedback entries."""
    feedbacks = db.query(Feedback).order_by(Feedback.createdAt.desc()).limit(100).all()
    return [
        {
            "id": f.id,
            "userId": f.userId,
            "user": {
                "name": f.user.name if f.user else "Student",
                "email": f.user.email if f.user else "Anonymous"
            },
            "rating": f.rating,
            "category": f.category,
            "type": f.category,
            "comment": f.comment,
            "message": f.comment,
            "createdAt": str(f.createdAt)
        }
        for f in feedbacks
    ]


@router.delete("/feedback/{feedback_id}")
def delete_feedback(
    feedback_id: str,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to resolve or remove student feedback."""
    target = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Feedback entry not found")
    db.delete(target)
    db.commit()
    return {"message": "Feedback resolved and removed"}


@router.post("/notifications")
def create_notification(
    payload: NotificationCreate,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to broadcast an announcement or exam update."""
    notif = Notification(
        title=payload.title,
        message=payload.message,
        type=payload.type or "info",
        target=payload.target or "all"
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return {"message": "Notification broadcasted successfully", "id": notif.id}


@router.delete("/notifications/{notif_id}")
def delete_notification(
    notif_id: str,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to delete a broadcast notification."""
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(notif)
    db.commit()
    return {"message": "Notification removed"}
