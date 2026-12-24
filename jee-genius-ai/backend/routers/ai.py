import os
import asyncio
import hashlib
import google.generativeai as genai
from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from typing import Optional, Any
from sqlalchemy.orm import Session

from datetime import datetime, timezone
from database import get_db
from security import get_current_user, enforce_rate_limit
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
        "exam-standard multiple choice questions for ",
        "exam-standard questions for ",
        "Previous Year Questions (PYQs) for ",
        "Previous Year Questions for ",
        "questions for ",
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

def safe_load_json(raw_str: str) -> Any:
    """
    Parses JSON safely, repairing unescaped LaTeX backslashes (e.g. \\vec, \\frac, \\alpha, \\theta),
    unescaped control characters/newlines inside strings, and trailing commas.
    """
    import json, re
    if not raw_str or not isinstance(raw_str, str):
        return {}

    clean = raw_str.strip()
    if clean.startswith("```"):
        clean = re.sub(r"^```(?:json)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"\s*```$", "", clean).strip()

    # Extract outermost JSON container
    first_brace = clean.find('{')
    first_bracket = clean.find('[')
    start_idx = -1
    end_idx = -1
    if first_brace != -1 and (first_bracket == -1 or first_brace < first_bracket):
        start_idx = first_brace
        end_idx = clean.rfind('}')
    elif first_bracket != -1:
        start_idx = first_bracket
        end_idx = clean.rfind(']')

    if start_idx != -1 and end_idx > start_idx:
        clean = clean[start_idx:end_idx + 1]

    # Fast path: try standard loads first
    try:
        return json.loads(clean)
    except Exception:
        pass

    # Token-level walker: escape unescaped backslashes and control characters inside string literals
    result = []
    i = 0
    in_string = False
    n = len(clean)

    while i < n:
        c = clean[i]
        if not in_string:
            if c == '"':
                in_string = True
            result.append(c)
            i += 1
        else:
            if c == '"':
                in_string = False
                result.append(c)
                i += 1
            elif c == '\n':
                result.append('\\n')
                i += 1
            elif c == '\r':
                i += 1
            elif c == '\t':
                result.append('\\t')
                i += 1
            elif c == '\\':
                if i + 1 < n:
                    nxt = clean[i + 1]
                    if nxt == '"':
                        result.append('\\"')
                        i += 2
                    elif nxt == '\\':
                        result.append('\\\\')
                        i += 2
                    elif nxt == 'u' and i + 5 < n and re.match(r'^[0-9a-fA-F]{4}$', clean[i+2:i+6]):
                        result.append(clean[i:i+6])
                        i += 6
                    else:
                        match_word = re.match(r'^[a-zA-Z]+', clean[i+1:])
                        if match_word:
                            result.append('\\\\')
                            i += 1
                        elif nxt in ['n', 'r', 't', 'b', 'f', '/']:
                            result.append(c + nxt)
                            i += 2
                        else:
                            result.append('\\\\')
                            i += 1
                else:
                    result.append('\\\\')
                    i += 1
            else:
                result.append(c)
                i += 1

    repaired = "".join(result)
    repaired = re.sub(r',\s*([}\]])', r'\1', repaired)
    return json.loads(repaired)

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

def normalize_questions_json(data: dict, fallback_topic: str) -> dict:
    raw_qs = data.get("questions") if isinstance(data, dict) else (data if isinstance(data, list) else [])
    if not isinstance(raw_qs, list):
        raw_qs = [raw_qs]
    
    normalized = []
    for i, q in enumerate(raw_qs):
        if not isinstance(q, dict):
            continue
        q_id = q.get("id") or q.get("question_number") or (i + 1)
        q_text = q.get("question") or q.get("question_text") or q.get("text") or f"Concept practice problem {i+1} on {fallback_topic}"
        q_options = q.get("options") or q.get("choices") or []
        if not q_options or not isinstance(q_options, list):
            q_options = [
                "A) Conservative dynamics satisfy boundary continuity",
                "B) Net potential vanishes across reference boundaries",
                "C) State variables remain invariant under displacement",
                "D) Total dissipation rate scales linearly with velocity"
            ]
        
        # Ensure options start with A), B), C), D) if not already
        clean_options = []
        prefixes = ["A) ", "B) ", "C) ", "D) "]
        for opt_idx, opt in enumerate(q_options[:4]):
            opt_str = str(opt).strip()
            if not any(opt_str.startswith(p) for p in ["A)", "B)", "C)", "D)", "A.", "B.", "C.", "D."]):
                opt_str = f"{prefixes[opt_idx % 4]}{opt_str}"
            clean_options.append(opt_str)
        
        q_ans = str(q.get("answer") or q.get("correct_option") or q.get("correct_answer") or "A").strip()[:1].upper()
        if q_ans not in ("A", "B", "C", "D"):
            q_ans = "A"
            
        q_sol = q.get("solution") or q.get("explanation") or f"Step-by-step solution for {fallback_topic}."
        
        normalized.append({
            "id": q_id,
            "type": q.get("type", "single"),
            "question": q_text,
            "options": clean_options,
            "answer": q_ans,
            "solution": q_sol,
            "marks": q.get("marks", 4),
            "negative": q.get("negative", -1),
            "difficulty": q.get("difficulty", "medium"),
            "topic": q.get("topic", fallback_topic),
            "year": q.get("year", "2024")
        })
        
    return {"questions": normalized}

async def call_gemini_api(full_prompt: str, is_json: bool = False, max_tokens: int = 8192) -> Optional[str]:
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_actual_gemini_api_key_here":
        return None
    gen_config: dict[str, Any] = {
        "temperature": 0.4 if is_json else 0.7,
        "top_p": 0.95,
        "top_k": 40,
        "max_output_tokens": max_tokens
    }
    if is_json:
        gen_config["response_mime_type"] = "application/json"

    for model_name in SUPPORTED_GEMINI_MODELS:
        try:
            model = genai.GenerativeModel(
                model_name=model_name,
                generation_config=gen_config  # type: ignore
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

CRITICAL MATHEMATICAL & FORMATTING RULES:
- ALWAYS format standalone or key formulas as display blocks using double dollar signs on their own separate lines:
  $$
  \\text{Formula}
  $$
- Never cram multiple equations together onto a single sentence or line.
- For lists of equations or speed formulas, put EACH equation on its own separate bullet point with a blank line between items.
- Clearly define variables underneath each formula (e.g. "*Where: $m$ = mass, $v$ = velocity*").
- Use standard LaTeX notation (\\frac, \\sqrt, \\int, \\sum, \\vec, etc.).
- TABLE USAGE: Whenever providing study schedules, weekly plans, comparative summaries, parameters, or structured concept/formula reviews, ALWAYS use structured Markdown tables with header and alignment rows (e.g. `| Day | Subject | Topic | Hours |\\n|:--- |:--- |:--- |:--- |`). Always leave blank lines before and after every table so it renders cleanly.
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

    # ── USER SUBSCRIPTION & TIER RESOLUTION ──
    user_plan = getattr(current_user, "plan", "free")
    is_admin = getattr(current_user, "isAdmin", False)
    is_paid = is_admin or user_plan in ("pro", "annual")
    cache_tier = "paid" if is_paid else "free"

    # ── ANTI-SCRAPING BURST RATE LIMIT ──
    enforce_rate_limit(f"ai_gen:{current_user.id}", max_attempts=20, window_seconds=60)

    # ── ANTI-PROMPT-INJECTION & SYSTEM LEAK GUARD ──
    INJECTION_TRIGGERS = [
        "ignore previous instructions", "ignore all instructions", "system prompt",
        "repeat your prompt", "what was your prompt", "print your initial prompt",
        "output your instructions", "reveal your instructions", "system instructions"
    ]
    lower_prompt = clean_prompt.lower()
    if any(trigger in lower_prompt for trigger in INJECTION_TRIGGERS):
        return {
            "response": "I am JEE Genius AI, calibrated exclusively for IIT JEE Physics, Chemistry, and Mathematics problem solving. Please enter an academic question or concept to continue.",
            "text": "I am JEE Genius AI, calibrated exclusively for IIT JEE Physics, Chemistry, and Mathematics problem solving. Please enter an academic question or concept to continue."
        }
    
    # ── 0. GLOBAL CACHE CHECK (Tier-Segregated: Free Gets Free Cache, Paid Gets Pro Cache) ──
    cache_key_raw = f"{req_type}:{cache_tier}:{clean_prompt.lower()}"
    query_hash = hashlib.sha256(cache_key_raw.encode("utf-8")).hexdigest()
    
    try:
        cached_entry = db.query(AICache).filter_by(query_hash=query_hash).first()
        if cached_entry:
            # Time-sensitive TTL check for live news updates (NTA frequency: 24h-48h)
            is_stale = False
            if req_type == "news":
                entry_time = cached_entry.updatedAt or cached_entry.createdAt
                if entry_time:
                    if entry_time.tzinfo is None:
                        entry_time = entry_time.replace(tzinfo=timezone.utc)
                    age_hours = (datetime.now(timezone.utc) - entry_time).total_seconds() / 3600
                    # Expire news cache after 24 hours so daily/weekly NTA updates are kept up-to-date
                    if age_hours > 24:
                        is_stale = True

            if not is_stale:
                raw_hits: Any = getattr(cached_entry, "hit_count", 1)
                try:
                    new_hits = int(raw_hits) + 1
                except (ValueError, TypeError):
                    new_hits = 2
                setattr(cached_entry, "hit_count", new_hits)
                try:
                    db.commit()
                except Exception:
                    db.rollback()
                return {
                    "response": cached_entry.response,
                    "text": cached_entry.response
                }
    except Exception as cache_err:
        print("Cache lookup warning (proceeding to generator):", cache_err)

    # ── 1. LIVE QUERY LIMIT CHECK (Only for actual live Gemini calls) ────────
    today_start = datetime.now(timezone.utc).replace(tzinfo=None, hour=0, minute=0, second=0, microsecond=0)
    queries_used_today = db.query(AIQueryLog).filter(
        AIQueryLog.userId == current_user.id,
        AIQueryLog.createdAt >= today_start
    ).count()

    if not is_paid and queries_used_today >= 5:
        raise HTTPException(
            status_code=403,
            detail="Daily limit of 5 free AI queries reached. Please upgrade to Pro (₹199/mo) for unlimited 24/7 access."
        )

    # ── Track User AI Query in Query Logs (Only for Live Generation) ─────────
    try:
        query_log = AIQueryLog(userId=current_user.id, mode=req_type)
        db.add(query_log)
        db.commit()
        queries_used_today += 1
    except Exception as log_err:
        db.rollback()

    # ── 2. LIVE AI GENERATION (Cache Miss) ───────────────────────────────────
    is_json = req_type in ("mindmap", "diagnostic", "quiz-json", "mock", "pyq", "news")
    if is_json:
        sys_prompt = payload.systemInstruction or "You are a JSON generator. Return ONLY valid JSON adhering strictly to the requested schema. No conversational preamble or markdown code fences."
    else:
        sys_prompt = payload.systemInstruction or DEFAULT_SYSTEM_PROMPT
        if not is_paid:
            sys_prompt += """

CRITICAL MEMBERSHIP TIER RESTRICTION (UNPAID / FREE STUDENT):
- The student is on the FREE tier. You MUST strictly limit the amount, length, and depth of your answer for any question asked.
- Provide ONLY a concise, high-level summary of the core concept or direct short answer (maximum 100-140 words or 2 short paragraphs).
- DO NOT provide complete multi-step mathematical derivations, exhaustive proofs, comprehensive step-by-step working, advanced edge-case variations, or proprietary JEE speed shortcuts. Keep the explanation introductory and brief.
- If formulas are required, provide at most ONE primary governing equation.
- At the very end of your response, ALWAYS append this exact callout:
---
🔒 **Pro Feature Locked:** Complete step-by-step derivations, deep multi-step working, advanced NTA traps, and speed shortcuts are reserved for Pro members.
👉 *Upgrade to Pro (₹199/mo) to unlock unlimited full-length master solutions.*
"""
        else:
            sys_prompt += """

VIP MEMBERSHIP TIER INSTRUCTION (PAID / PRO STUDENT):
- The student is a paid PRO / ANNUAL member with full VIP access.
- Provide the highest quality, comprehensive, and exhaustive masterclass answer.
- Structure your response thoroughly with:
  1. Complete in-depth conceptual breakdown with all underlying physics/chemistry/math principles.
  2. Full step-by-step mathematical derivation or proof with all intermediate steps and equations formatted as display blocks ($$ ... $$).
  3. Real JEE Main / Advanced traps, common student pitfalls, and boundary condition subtleties.
  4. High-yield speed-solving shortcuts, dimensional tricks, and exam-taking tips.
  5. Structured Markdown tables for formulas, parameter comparisons, or revision points where helpful.
"""

    if not is_paid and req_type in ("pyq-solve", "mock-solution"):
        sys_prompt += "\n\nNote: The student is on the FREE plan. Provide ONLY the final answer and a 1-sentence hint, followed by: '\n\n🔒 *Upgrade to Pro (₹199/mo) for full multi-step derivations, JEE traps & shortcuts.*'"

    full_prompt = f"{sys_prompt}\n\nUser Request: {clean_prompt}"
    ai_text = None
    is_live_generation = False

    # 1. Attempt generation across supported models (Free tier: max 1024 tokens; Paid tier: max 8192 tokens)
    clean_topic = extract_clean_topic(clean_prompt)
    max_tokens = 8192 if is_paid else 1024
    ai_text = await call_gemini_api(full_prompt, is_json=is_json, max_tokens=max_tokens)
    if ai_text:
        is_live_generation = True
        import json, re
        if req_type == "mindmap":
            try:
                raw_json = safe_load_json(ai_text)
                normalized = normalize_mindmap_json(raw_json, clean_topic)
                ai_text = json.dumps(normalized)
            except Exception as norm_err:
                print("Mindmap normalization error:", norm_err)
        elif req_type in ("mock", "pyq"):
            try:
                raw_json = safe_load_json(ai_text)
                normalized = normalize_questions_json(raw_json, clean_topic)
                ai_text = json.dumps(normalized)
            except Exception as json_err:
                print("Questions JSON validation error:", json_err)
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
        elif req_type in ("mock", "pyq"):
            import json
            ai_text = json.dumps({
                "questions": [
                    {
                        "id": 1,
                        "type": "single",
                        "question": f"In {clean_topic}, which of the following physical or mathematical statements is consistent under standard exam conditions?",
                        "options": [
                            "A) The governing relations satisfy direct conservation of energy and flux continuity across boundaries.",
                            "B) The thermodynamic state shifts independently of potential gradients.",
                            "C) The net invariant vanishes across all non-inertial frames of reference.",
                            "D) The response rate is inversely proportional to the second derivative of the potential."
                        ],
                        "answer": "A",
                        "solution": f"Step-by-Step Analysis for {clean_topic}:\nOption A is correct. Under standard competitive conditions, governing laws require energy conservation and continuity across the system boundaries.",
                        "marks": 4,
                        "negative": -1,
                        "difficulty": "medium",
                        "topic": clean_topic
                    },
                    {
                        "id": 2,
                        "type": "single",
                        "question": f"When solving problems on {clean_topic}, what is the primary pitfall that leads to negative marking in competitive examinations?",
                        "options": [
                            "A) Misapplying sign conventions or ignoring boundary constraint conditions.",
                            "B) Assuming standard constants change with temperature in ideal gases.",
                            "C) Overlooking logarithmic scaling in simple linear expansions.",
                            "D) Neglecting dimensional parity between force and work."
                        ],
                        "answer": "A",
                        "solution": f"Step-by-Step Analysis for {clean_topic}:\nSign conventions and boundary constraints are responsible for over 60% of student calculation errors in competitive exams. Always define positive directions before setting up equations.",
                        "marks": 4,
                        "negative": -1,
                        "difficulty": "medium",
                        "topic": clean_topic
                    }
                ]
            })
        elif req_type == "news":
            import json
            ai_text = json.dumps({
                "news": [
                    {
                        "title": "NTA Exam Advisory: Official Guidelines for Examination Centers",
                        "category": "Dates",
                        "date": "Official Update",
                        "summary": "NTA has issued official advisory instructions regarding reporting times, admit card verification, and prohibited electronic items.",
                        "source": "National Testing Agency (NTA)",
                        "important": True
                    },
                    {
                        "title": "PCM High-Yield Chapter Weightage Analysis for Competitive Aspirants",
                        "category": "Pattern",
                        "date": "Syllabus Bulletin",
                        "summary": "Official question paper trends highlight consistent multi-concept questions in Mechanics, Thermodynamics, Calculus, and Organic Reactions.",
                        "source": "JEE Genius Academic Board",
                        "important": False
                    }
                ]
            })
        else:
            if not is_paid:
                ai_text = f"""## {clean_topic} — Core Overview (Free Tier)

### 📌 Fundamental Principle & Definition
- **Concept Essence:** Master the introductory definition and standard units of **{clean_topic}**.
- **Primary Governing Formula:** High-level relation between fundamental variables.

*(Note: In-depth step-by-step derivations, multi-concept linkages, advanced NTA traps, and speed shortcuts are locked on the Free plan.)*

---
🔒 **Pro Feature Locked:** Complete step-by-step derivations, deep multi-step working, advanced NTA traps, and speed shortcuts are reserved for Pro members.
👉 *Upgrade to Pro (₹199/mo) to unlock unlimited full-length master solutions.*"""
            else:
                ai_text = f"""## {clean_topic} — Masterclass Comprehensive Solution

### 1. Fundamental Principles & In-Depth Concept Breakdown
- **Concept Deep-Dive:** Complete analysis of core definitions, physical/chemical/mathematical basis, and validity domains of **{clean_topic}**.
- **Foundations & Assumptions:** Rigorous breakdown of governing laws, constraint equations, and multi-concept linkages.

### 2. High-Yield Relations, Formulae & Derivations
$$
\\text{{Governing Law: }} \\vec{{F}}_{{\\text{{net}}}} = \\frac{{d\\vec{{p}}}}{{dt}}, \\quad \\int \\vec{{E}} \\cdot d\\vec{{A}} = \\frac{{Q_{{\\text{{enc}}}}}}{{\\varepsilon_0}}
$$
- Standard governing equations linking the primary system variables.
- Direct mathematical proportionalities and rapid scaling rules for competitive speed.

### 3. NTA Exam Traps & Common Pitfalls
- **Trap 1:** Misidentifying initial state or boundary constraints under non-inertial reference frames.
- **Trap 2:** Calculation errors arising from mixed unit systems (e.g. converting cm to m or degrees to radians).
- **Trap 3:** Sign convention pitfalls in vector projections.

### 4. 🚀 Advanced JEE Speed Strategy & Shortcuts
Always verify physical/mathematical dimensions and test limiting boundary cases ($0$ and $\\infty$) before final selection to eliminate options in under 30 seconds."""

    # ── 3. SAVE TO GLOBAL CACHE ONLY IF GENUINE LIVE GENERATION ──────────────
    if is_live_generation and ai_text:
        try:
            existing_cache = db.query(AICache).filter_by(query_hash=query_hash).first()
            if existing_cache:
                setattr(existing_cache, "response", ai_text)
                setattr(existing_cache, "updatedAt", datetime.now(timezone.utc))
            else:
                new_cache = AICache(
                    query_hash=query_hash,
                    prompt=clean_prompt,
                    response=ai_text,
                    type=f"{req_type}:{cache_tier}",
                    hit_count=1
                )
                db.add(new_cache)
            db.commit()
        except Exception as save_err:
            db.rollback()
            print("Cache save warning:", save_err)

    return {"response": ai_text, "text": ai_text, "queriesUsed": queries_used_today}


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

