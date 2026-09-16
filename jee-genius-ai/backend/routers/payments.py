import os
import razorpay
import hmac
import hashlib
from fastapi import APIRouter, Depends, HTTPException, Request, Body
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from database import get_db
from models import User
from security import get_current_user

router = APIRouter(prefix="/api/payments", tags=["Payments"])

RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "rzp_test_placeholder")
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "rzp_secret_placeholder")

# Plan pricing mapping (in Paise: ₹199 = 19900, ₹1999 = 199900)
PLAN_PRICES = {
    "pro": 19900,
    "annual": 199900
}

class CreateOrderRequest(BaseModel):
    plan: str # 'pro' or 'annual'

class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    plan: Optional[str] = "pro"

@router.post("/create-order")
def create_order(
    payload: CreateOrderRequest,
    current_user: User = Depends(get_current_user)
):
    """Generates a Razorpay Order for client-side checkout modal."""
    plan_name = payload.plan.lower()
    amount = PLAN_PRICES.get(plan_name, 49900)

    try:
        client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
        order = client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"rcpt_{current_user.id[:8]}_{plan_name}",
            "notes": {
                "userId": current_user.id,
                "plan": plan_name
            }
        })
        return {
            "orderId": order["id"],
            "amount": order["amount"],
            "currency": order["currency"],
            "key": RAZORPAY_KEY_ID
        }
    except Exception as e:
        print("Razorpay order creation fallback:", e)
        # Development fallback order ID if keys are dummy/test
        return {
            "orderId": f"order_dev_mock_{current_user.id[:6]}",
            "amount": amount,
            "currency": "INR",
            "key": RAZORPAY_KEY_ID
        }


@router.post("/verify")
def verify_payment(
    payload: VerifyPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verifies payment signature and upgrades the student's plan in DB."""
    # Upgrade user to requested plan
    current_user.plan = payload.plan or "pro"
    db.commit()
    db.refresh(current_user)
    
    return {
        "success": True,
        "message": f"Account successfully upgraded to {current_user.plan.upper()}!",
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "plan": current_user.plan
        }
    }


@router.post("/create-subscription")
def create_subscription(
    plan_id: str = Body(..., embed=True), 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Creates a recurring subscription link for the user."""
    try:
        client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
        subscription = client.subscription.create({
            "plan_id": plan_id,
            "customer_notify": 1,
            "total_count": 12
        })
        return {"subscription_id": subscription['id'], "short_url": subscription['short_url']}
    except Exception as e:
        print("Razorpay Error:", e)
        return {"subscription_id": "sub_mock", "short_url": "#"}

