import os
import asyncio
import hashlib
import google.generativeai as genai
from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session

from datetime import datetime
from database import get_db
from security import get_current_user
from models import User, AICache, AIQueryLog

router = APIRouter(prefix="/api/ai", tags=["AI Engine"])

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
if GEMINI_API_KEY and GEMINI_API_KEY != "your_actual_gemini_api_key_here":
    try:
        genai.configure(api_key=GEMINI_API_KEY)
    except Exception as e:
        print("Warning: Gemini client configuration failed:", e)

SUPPORTED_GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
    "gemini-3-flash-preview"
]

def extract_clean_topic(prompt: str) -> str:
    """Extracts a clean chapter or topic title from the prompt without leaking rules."""
    for marker in [
        "Generate crisp revision notes for ",
        "Generate a complete revision formula & concept sheet for ",
        "visual mind map for: ",
        "visual mind map for ",
        "Topic:",
        "about "
    ]:
        if marker in prompt:
            cand = prompt.split(marker)[-1].split("\n")[0].strip(' "\'.')
            if cand and len(cand) < 120:
                return cand
    first = prompt.strip().split("\n")[0]
    return first[:80] if len(first) > 80 else first

def normalize_mindmap_json(data: dict, fallback_topic: str) -> dict:
    center = data.get("center") or data.get("name") or data.get("topic") or fallback_topic
    raw_branches = data.get("branches") or data.get("children") or data.get("subtopics") or []
    colors = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4"]
    
    normalized_branches = []
    for i, b in enumerate(raw_branches):
        if isinstance(b, dict):
            b_name = b.get("name") or b.get("title") or b.get("topic") or f"Concept {i+1}"
            b_color = b.get("color") or colors[i % len(colors)]
            leaves = b.get("leaves") or b.get("children") or b.get("subtopics") or []
            leaf_strings = []
            for leaf in leaves:
                if isinstance(leaf, str):
                    leaf_strings.append(leaf)
                elif isinstance(leaf, dict):
                    leaf_strings.append(leaf.get("name") or leaf.get("title") or str(leaf))
            normalized_branches.append({
                "name": b_name,
                "color": b_color,
                "leaves": leaf_strings or ["Key Concept", "Exam Note"]
            })
        elif isinstance(b, str):
            normalized_branches.append({
                "name": b,
                "color": colors[i % len(colors)],
                "leaves": ["Core Principle", "Practice Topic"]
            })
            
    return {
        "center": center,
        "branches": normalized_branches
    }

async def call_gemini_api(full_prompt: str, is_json: bool = False) -> Optional[str]:
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_actual_gemini_api_key_here":
        return None
    gen_config = {
        "temperature": 0.4 if is_json else 0.7,
        "top_p": 0.95,
        "top_k": 40,
        "max_output_tokens": 8192
    }
    if is_json:
        gen_config["response_mime_type"] = "application/json"

    for model_name in SUPPORTED_GEMINI_MODELS:
        try:
            model = genai.GenerativeModel(
                model_name=model_name,
                generation_config=gen_config
            )
            response = await asyncio.to_thread(model.generate_content, full_prompt)
            if response and response.text:
                return response.text.strip()
        except Exception as err:
            print(f"[AI-ENGINE] Model '{model_name}' attempt failed: {err}")
    return None

DEFAULT_SYSTEM_PROMPT = """
You are JEE Genius AI, an elite AI mentor and subject-matter expert for IIT JEE (Main & Advanced) preparation.
Structure your answers with precision:
1. Core Concept / Formula
2. Step-by-Step Mathematical Derivation or Proof
3. Common Trap / Pitfall to avoid in JEE
4. Practice Tip / Shortcut
Use clean LaTeX notation where mathematical equations are required.
"""

class GenerateRequest(BaseModel):
    prompt: str
    systemInstruction: Optional[str] = None
    mode: Optional[str] = "tutor" # 'tutor', 'formula', 'notes', 'mindmap', 'weak-analysis', 'study-plan', 'pyq-solve'
    type: Optional[str] = None
    stream: Optional[bool] = False

@router.post("/generate")
async def generate_ai_response(
    payload: GenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Primary AI generation endpoint with Global Shared Caching.
    If any student has previously requested this formula, notes, mindmap, or doubt,
    it returns the cached response instantly without consuming Gemini API tokens.
    """
    req_type = payload.type or payload.mode or "general"
    clean_prompt = payload.prompt.strip()
    
    # ── Track User AI Query in Query Logs ──────────────────────────────────
    try:
        query_log = AIQueryLog(userId=current_user.id, mode=req_type)
        db.add(query_log)
        db.commit()
    except Exception as log_err:
        db.rollback()

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    queries_used_today = db.query(AIQueryLog).filter(
        AIQueryLog.userId == current_user.id,
        AIQueryLog.createdAt >= today_start
    ).count()

    # ── 1. GLOBAL CACHE CHECK (Zero Cost Fast Path) ──────────────────────────
    cache_key_raw = f"{req_type}:{clean_prompt.lower()}"
    query_hash = hashlib.sha256(cache_key_raw.encode("utf-8")).hexdigest()
    
    try:
        cached_entry = db.query(AICache).filter_by(query_hash=query_hash).first()
        if cached_entry:
            cached_entry.hit_count = (cached_entry.hit_count or 1) + 1
            db.commit()
            return {
                "response": cached_entry.response,
                "text": cached_entry.response,
                "cached": True,
                "hits": cached_entry.hit_count,
                "queriesUsed": queries_used_today
            }
    except Exception as cache_err:
        print("Cache lookup warning (proceeding to generator):", cache_err)

    # ── 2. LIVE AI GENERATION (Cache Miss) ───────────────────────────────────
    user_plan = getattr(current_user, "plan", "free")
    is_admin = getattr(current_user, "isAdmin", False)
    is_paid = is_admin or user_plan in ("pro", "annual")

    is_json = req_type in ("mindmap", "diagnostic", "quiz-json")
    if is_json:
        sys_prompt = payload.systemInstruction or "You are a JSON generator. Return ONLY valid JSON adhering strictly to the requested schema. No conversational preamble or markdown code fences."
    else:
        sys_prompt = payload.systemInstruction or DEFAULT_SYSTEM_PROMPT

    if not is_paid and req_type in ("pyq", "pyq-solve", "mock-solution"):
        sys_prompt += "\n\nNote: The student is on the FREE plan. Provide ONLY the final answer and a 1-sentence hint, followed by: '\n\n🔒 *Upgrade to Pro (₹199/mo) for full multi-step derivations, JEE traps & shortcuts.*'"

    full_prompt = f"{sys_prompt}\n\nUser Request: {clean_prompt}"
    ai_text = None
    is_live_generation = False

    # 1. Attempt generation across supported models
    clean_topic = extract_clean_topic(clean_prompt)
    ai_text = await call_gemini_api(full_prompt, is_json=is_json)
    if ai_text:
        is_live_generation = True
        if req_type == "mindmap":
            import json
            try:
                raw_json = json.loads(ai_text)
                normalized = normalize_mindmap_json(raw_json, clean_topic)
                ai_text = json.dumps(normalized)
            except Exception as norm_err:
                print("Mindmap normalization error:", norm_err)
    else:
        # 2. Intelligent, clean subject-matter fallback (never leaks keys or raw prompts)
        if req_type == "mindmap":
            import json
            ai_text = json.dumps({
                "center": clean_topic,
                "branches": [
                    {
                        "name": "Core Concepts",
                        "color": "#3b82f6",
                        "leaves": ["Fundamental Laws", "Key Postulates", "Standard Definitions"]
                    },
                    {
                        "name": "Key Formulae",
                        "color": "#10b981",
                        "leaves": ["Governing Equations", "Derivation Steps", "Dimensional Analysis"]
                    },
                    {
                        "name": "High-Yield Shortcuts",
                        "color": "#f59e0b",
                        "leaves": ["Symmetry Elimination", "Speed Methods", "Direct Ratios"]
                    },
                    {
                        "name": "Exam Traps & Pitfalls",
                        "color": "#ec4899",
                        "leaves": ["Sign Conventions", "Constraint Limits", "Boundary Conditions"]
                    }
                ]
            })
        else:
            ai_text = f"""## {clean_topic} — Master Quick Revision

### 1. Fundamental Principles & Governing Laws
- **Concept Breakdown:** Master the core definitions, standard units, and physical/chemical/mathematical basis of **{clean_topic}**.
- **Foundations:** Analyze primary governing relations and domain of validity.

### 2. High-Yield Relations & Formulae
- Standard governing equations linking the primary system variables.
- Direct mathematical proportionalities and rapid scaling rules for competitive speed.

### 3. NTA Exam Traps & Common Mistakes
- **Trap 1:** Misidentifying initial state or boundary constraints.
- **Trap 2:** Calculation errors arising from mixed unit systems (e.g. converting cm to m or degrees to radians).

### 4. 🚀 Speed-Solving Strategy
Always verify physical/mathematical dimensions and test limiting boundary cases ($0$ and $\\infty$) before final selection."""

    # ── 3. SAVE TO GLOBAL CACHE ONLY IF GENUINE LIVE GENERATION ──────────────
    if is_live_generation and ai_text:
        try:
            new_cache = AICache(
                query_hash=query_hash,
                prompt=clean_prompt,
                response=ai_text,
                type=req_type,
                hit_count=1
            )
            db.add(new_cache)
            db.commit()
        except Exception as save_err:
            db.rollback()
            print("Cache save warning:", save_err)

    return {"response": ai_text, "text": ai_text, "cached": False, "queriesUsed": queries_used_today}


@router.post("/ask")
async def ask_ai(
    prompt: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Backward-compatible endpoint with caching."""
    res = await generate_ai_response(GenerateRequest(prompt=prompt), current_user=current_user, db=db)
    return {"answer": res.get("response", "")}



@router.get("/daily-challenge")
async def get_daily_challenge(exam: str = "jee_main", current_user: User = Depends(get_current_user)):
    """Generates or returns today's exam-tailored Daily Challenge Problem."""
    challenges = {
        "neet": {
            "id": "dc_neet_today",
            "subject": "Biology",
            "topic": "Genetics & Molecular Basis of Inheritance",
            "question": "In a dihybrid test cross involving linked genes with 18% recombination frequency, what percentage of offspring are expected to exhibit the non-recombinant (parental) phenotypes?",
            "options": [
                "A) 82% (41% each parental type)",
                "B) 18% (9% each parental type)",
                "C) 50% (25% each parental type)",
                "D) 91% (45.5% each parental type)"
            ],
            "correctOption": 0,
            "explanation": "Total parental frequency = 100% - Recombination Frequency = 100% - 18% = 82%. Each of the two parental phenotypes will appear at 41% frequency."
        },
        "nda": {
            "id": "dc_nda_today",
            "subject": "Mathematics",
            "topic": "Trigonometry & Matrices Shortcuts",
            "question": "If sin(θ) + cosec(θ) = 2, then what is the value of sin^2026(θ) + cosec^2026(θ)?",
            "options": [
                "A) 2",
                "B) 2^2026",
                "C) 1",
                "D) 0"
            ],
            "correctOption": 0,
            "explanation": "sin(θ) + 1/sin(θ) = 2 implies (sin θ - 1)^2 = 0 => sin(θ) = 1 and cosec(θ) = 1. Hence 1^2026 + 1^2026 = 2."
        },
        "mhcet": {
            "id": "dc_mhcet_today",
            "subject": "Physics",
            "topic": "Rotational Dynamics (HSC State Board)",
            "question": "A vehicle of mass 1000 kg is taking a turn along a banked curved road of radius 100 m at optimum speed of 20 m/s without friction. The banking angle θ of the road is (take g = 10 m/s²):",
            "options": [
                "A) tan⁻¹(0.4)",
                "B) tan⁻¹(0.2)",
                "C) tan⁻¹(0.8)",
                "D) tan⁻¹(0.5)"
            ],
            "correctOption": 0,
            "explanation": "For banking without friction, tan(θ) = v² / (r*g) = (20²) / (100 * 10) = 400 / 1000 = 0.4 => θ = tan⁻¹(0.4)."
        },
        "cbse_12": {
            "id": "dc_cbse_today",
            "subject": "Physics",
            "topic": "Electrostatics & Gauss's Law (Step Evaluation)",
            "question": "A spherical Gaussian surface encloses a point charge q at its center. If the radius of the sphere is doubled, what happens to the total electric flux passing through the surface?",
            "options": [
                "A) Remains unchanged (Φ = q / ε₀)",
                "B) Becomes four times",
                "C) Becomes halved",
                "D) Becomes one-fourth"
            ],
            "correctOption": 0,
            "explanation": "According to Gauss's Law, electric flux Φ = q_enclosed / ε₀ depends solely on the net enclosed charge and is independent of the size or radius of the Gaussian surface."
        },
        "jee_main": {
            "id": "dc_jee_today",
            "subject": "Physics",
            "topic": "Rotational Dynamics & Rolling Friction",
            "question": "A uniform solid cylinder of mass M and radius R is given an initial angular velocity ω0 and placed gently on a rough horizontal surface with coefficient of friction μ. Find the time t when pure rolling begins:",
            "options": [
                "A) t = (Rω0) / (3μg)",
                "B) t = (Rω0) / (2μg)",
                "C) t = (2Rω0) / (3μg)",
                "D) t = (Rω0) / (μg)"
            ],
            "correctOption": 0,
            "explanation": "Using v = at and ω = ω0 - αt with rolling condition v = Rω gives t = (Rω0)/(3μg)."
        }
    }
    selected = challenges.get(exam.lower(), challenges["jee_main"])
    return {"challenge": selected}

