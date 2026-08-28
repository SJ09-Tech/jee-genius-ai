"""
=============================================================================
LEARNING PYTHON: routers/payments.py
-----------------------------------------------------------------------------
This replaces your `server/routes/payments.js`.
It uses the Python Razorpay SDK to create subscriptions and listen to webhooks.
=============================================================================
"""

import os
import razorpay
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import get_db
from models import User
from security import get_current_user

router = APIRouter(prefix="/api/payments", tags=["Payments"])

# Razorpay API Keys (Set these in .env in production)
RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "your_key_id")
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "your_key_secret")

# Initialize Razorpay Client in Python
client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

@router.post("/create-subscription")
def create_subscription(
    plan_id: str, 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Creates a new subscription link for the user.
    """
    try:
        # Ask Razorpay to create a subscription for this plan
        subscription = client.subscription.create({
            "plan_id": plan_id,
            "customer_notify": 1,
            "total_count": 12 # E.g. 12 months
        })
        
        return {"subscription_id": subscription['id'], "short_url": subscription['short_url']}
    except Exception as e:
        print("Razorpay Error:", e)
        raise HTTPException(status_code=500, detail="Failed to create subscription")
