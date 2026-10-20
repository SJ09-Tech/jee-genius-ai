from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid

from database import get_db
from models import User, Note
from security import get_current_user

router = APIRouter(prefix="/api/notes", tags=["Notes"])

class NoteCreate(BaseModel):
    title: str
    content: Optional[str] = ""
    subject: Optional[str] = "General"
    tags: Optional[str] = ""
    isPinned: Optional[bool] = False

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    subject: Optional[str] = None
    tags: Optional[str] = None
    isPinned: Optional[bool] = None

def format_note(n: Note) -> dict:
    return {
        "id": n.id,
        "title": n.title,
        "content": n.content,
        "subject": n.subject,
        "tags": n.tags.split(",") if n.tags else [],
        "isPinned": n.isPinned,
        "createdAt": str(n.createdAt),
        "updatedAt": str(n.updatedAt)
    }

@router.get("")
def list_user_notes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieves all personal study notes for the authenticated student."""
    notes = db.query(Note).filter(
        Note.userId == current_user.id
    ).order_by(Note.isPinned.desc(), Note.updatedAt.desc()).all()
    return [format_note(n) for n in notes]


@router.post("")
def create_note(
    payload: NoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Creates a new study note."""
    new_note = Note(
        userId=current_user.id,
        title=payload.title,
        content=payload.content or "",
        subject=payload.subject or "General",
        tags=payload.tags or "",
        isPinned=payload.isPinned or False
    )
    db.add(new_note)
    db.commit()
    db.refresh(new_note)
    return format_note(new_note)


@router.get("/{note_id}")
def get_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    note = db.query(Note).filter(Note.id == note_id, Note.userId == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return format_note(note)


@router.put("/{note_id}")
def update_note(
    note_id: str,
    payload: NoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    note = db.query(Note).filter(Note.id == note_id, Note.userId == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
        
    if payload.title is not None:
        setattr(note, "title", payload.title)
    if payload.content is not None:
        setattr(note, "content", payload.content)
    if payload.subject is not None:
        setattr(note, "subject", payload.subject)
    if payload.tags is not None:
        setattr(note, "tags", payload.tags)
    if payload.isPinned is not None:
        setattr(note, "isPinned", payload.isPinned)
        
    db.commit()
    db.refresh(note)
    return format_note(note)


@router.delete("/{note_id}")
def delete_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    note = db.query(Note).filter(Note.id == note_id, Note.userId == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
        
    db.delete(note)
    db.commit()
    return {"message": "Note deleted successfully"}


@router.get("/my-uploads")
def list_user_uploads(current_user: User = Depends(get_current_user)):
    """Returns list of student uploaded PDF materials."""
    return {"uploads": []}
