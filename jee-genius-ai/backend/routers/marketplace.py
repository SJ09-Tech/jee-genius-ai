import os
import shutil
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional, List

from database import get_db
from models import User, MarketplaceResource
from security import get_current_user, verify_admin_user, get_optional_user

router = APIRouter(prefix="/api/marketplace", tags=["Marketplace"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

class ResourceUpdateRequest(BaseModel):
    isFree: Optional[bool] = None
    price: Optional[float] = None
    isDownloadable: Optional[bool] = None

def format_resource(r: MarketplaceResource, user_plan: str = "free") -> dict:
    is_locked = (not r.isFree) and (user_plan == "free")
    return {
        "id": r.id,
        "title": r.title,
        "fileUrl": r.fileUrl,
        "isFree": r.isFree,
        "price": r.price,
        "isDownloadable": r.isDownloadable,
        "isLocked": is_locked,
        "createdAt": str(r.createdAt)
    }

@router.get("")
def list_resources(
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """Returns all study materials & PDFs available in the library marketplace."""
    resources = db.query(MarketplaceResource).order_by(MarketplaceResource.createdAt.desc()).all()
    user_plan = str(current_user.plan or "free") if current_user else "free"
    return [format_resource(r, user_plan) for r in resources]


@router.post("/upload")
def upload_resource(
    document: UploadFile = File(...),
    title: str = Form(...),
    isFree: bool = Form(True),
    price: float = Form(0.0),
    isDownloadable: bool = Form(True),
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    if not document.filename or not document.filename.lower().endswith(('.pdf', '.txt', '.epub')):
        raise HTTPException(status_code=400, detail="Only PDF and text study materials are supported.")

    safe_filename = document.filename or "document.pdf"
    unique_filename = f"{uuid.uuid4().hex[:8]}_{safe_filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(document.file, buffer)

    file_url = f"/uploads/{unique_filename}"

    new_res = MarketplaceResource(
        title=title.strip(),
        fileUrl=file_url,
        isFree=isFree,
        price=price,
        isDownloadable=isDownloadable
    )
    db.add(new_res)
    db.commit()
    db.refresh(new_res)

    return {
        "message": "Resource uploaded successfully!",
        "resource": format_resource(new_res, "admin")
    }


@router.put("/{resource_id}")
def update_resource(
    resource_id: str,
    payload: ResourceUpdateRequest,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to update pricing or download availability."""
    res_obj = db.query(MarketplaceResource).filter(MarketplaceResource.id == resource_id).first()
    if not res_obj:
        raise HTTPException(status_code=404, detail="Resource not found")

    if payload.isFree is not None:
        res_obj.isFree = payload.isFree
    if payload.price is not None:
        res_obj.price = payload.price
    if payload.isDownloadable is not None:
        res_obj.isDownloadable = payload.isDownloadable

    db.commit()
    db.refresh(res_obj)
    return format_resource(res_obj, "admin")


@router.delete("/{resource_id}")
def delete_resource(
    resource_id: str,
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to delete a resource and remove its local file."""
    res_obj = db.query(MarketplaceResource).filter(MarketplaceResource.id == resource_id).first()
    if not res_obj:
        raise HTTPException(status_code=404, detail="Resource not found")

    # Clean up local file if stored under uploads
    if res_obj.fileUrl.startswith("/uploads/"):
        local_name = os.path.basename(res_obj.fileUrl)
        local_path = os.path.join(UPLOAD_DIR, local_name)
        if os.path.exists(local_path):
            try:
                os.remove(local_path)
            except Exception as e:
                print("Failed to remove file from disk:", e)

    db.delete(res_obj)
    db.commit()
    return {"message": "Resource removed successfully"}
