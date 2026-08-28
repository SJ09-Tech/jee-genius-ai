"""
=============================================================================
LEARNING PYTHON: routers/ai.py
-----------------------------------------------------------------------------
This replaces your `server/routes/ai.js`.
It handles generating AI responses using the Google Gemini SDK for Python.

Notice how we use `Depends(verify_premium_user)` on the `/ask` route.
If a free user tries to call this route, FastAPI will automatically block them
before the function even runs, returning a 403 Forbidden!
=============================================================================
"""

import os
import json
from fastapi import APIRouter, Depends, HTTPException, Body
import google.generativeai as genai

# Import our custom premium lock!
from security import verify_premium_user
from models import User

router = APIRouter(prefix="/api/ai", tags=["AI Engine"])

# In Python, we load environment variables from the OS
# (Make sure you have a .env file loaded or set these system variables)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "your_gemini_api_key_here")

# Configure the Gemini client
genai.configure(api_key=GEMINI_API_KEY)

# Define the exact model we are using (same as Node.js)
generation_config = {
  "temperature": 0.7,
  "top_p": 0.95,
  "top_k": 40,
  "max_output_tokens": 8192,
  "response_mime_type": "text/plain",
}

model = genai.GenerativeModel(
  model_name="gemini-2.0-flash-exp",
  generation_config=generation_config,
)

SYSTEM_PROMPT = """
You are JEE Genius AI, an elite tutor specializing in the IIT JEE Main and Advanced syllabus.
Your goal is to solve problems step-by-step, explain concepts clearly, and guide students
to the correct answer without just giving it away immediately.
"""

# The 'current_user: User = Depends(verify_premium_user)' acts as the gatekeeper!
@router.post("/ask")
async def ask_ai(
    prompt: str = Body(..., embed=True),
    current_user: User = Depends(verify_premium_user)
):
    """
    Sends a prompt to Gemini. 
    ONLY premium users can reach this code.
    """
    try:
        # In Python's Gemini SDK, we use model.generate_content()
        full_prompt = f"{SYSTEM_PROMPT}\n\nStudent Question: {prompt}\n\nYour Answer:"
        response = model.generate_content(full_prompt)
        
        return {"answer": response.text}
    except Exception as e:
        print("Gemini Error:", e)
        raise HTTPException(status_code=500, detail="Failed to generate AI response")
