from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional

from database import get_db
from models import User, DocumentChunk, AICache
from security import verify_admin_user, get_current_user

router = APIRouter(prefix="/api/knowledge", tags=["Knowledge & Admin"])

class IngestRequest(BaseModel):
    title: str
    content: str
    subject: Optional[str] = "General"
    chapter: Optional[str] = "General"

@router.get("/documents")
def list_documents(
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to list all ingested knowledge documents."""
    chunks = db.query(DocumentChunk).all()
    # Group by title
    doc_map = {}
    for c in chunks:
        t = c.title
        if t not in doc_map:
            doc_map[t] = {
                "id": c.id,
                "title": t,
                "subject": c.subject or "General",
                "chapter": c.chapter or "General",
                "chunks": 0,
                "createdAt": str(c.createdAt)
            }
        doc_map[t]["chunks"] += 1

    return list(doc_map.values())


@router.post("/ingest")
def ingest_document(
    payload: IngestRequest,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to ingest a new textbook chapter or syllabus document."""
    text = payload.content.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    # Split into ~1000-character chunks
    chunk_size = 1000
    paragraphs = text.split("\n\n")
    current_chunk = []
    current_len = 0
    chunks_created = 0

    for p in paragraphs:
        current_chunk.append(p)
        current_len += len(p)
        if current_len >= chunk_size:
            chunk_text = "\n\n".join(current_chunk)
            db.add(DocumentChunk(
                title=payload.title,
                content=chunk_text,
                subject=payload.subject,
                chapter=payload.chapter,
                pageNumber=chunks_created + 1
            ))
            chunks_created += 1
            current_chunk = []
            current_len = 0

    if current_chunk:
        chunk_text = "\n\n".join(current_chunk)
        db.add(DocumentChunk(
            title=payload.title,
            content=chunk_text,
            subject=payload.subject,
            chapter=payload.chapter,
            pageNumber=chunks_created + 1
        ))
        chunks_created += 1

    db.commit()
    return {"message": f"Successfully ingested {payload.title}", "chunks": chunks_created}


@router.delete("/documents/{title}")
def delete_document(
    title: str,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to delete a knowledge document by title."""
    deleted_count = db.query(DocumentChunk).filter(DocumentChunk.title == title).delete()
    db.commit()
    return {"message": f"Deleted {deleted_count} chunks for document: {title}"}


@router.get("/cache")
def get_ai_cache_stats(
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to view all cached AI queries and hit rates."""
    caches = db.query(AICache).order_by(AICache.hit_count.desc()).limit(100).all()
    total_hits = db.query(func.sum(AICache.hit_count)).scalar() or 0
    
    return {
        "cachedQueries": len(caches),
        "totalHits": total_hits,
        "cache": [
            {
                "id": c.id,
                "type": c.type,
                "prompt": c.prompt,
                "response": c.response[:200] + "..." if len(c.response) > 200 else c.response,
                "hit_count": c.hit_count,
                "createdAt": str(c.createdAt)
            }
            for c in caches
        ]
    }


@router.delete("/cache")
def flush_ai_cache(
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to flush and reset the AI cache."""
    count = db.query(AICache).delete()
    db.commit()
    return {"message": f"AI Cache flushed successfully. {count} entries cleared."}
