# 🚀 JEE Genius AI — Zero-Cost Architecture & Scaling Implementation Plan

An unbiased, highly-optimized engineering roadmap tailored for a ₹0 budget, scaling up to 10,000+ active JEE aspirants using modern cloud free tiers, client-side algorithms, and global shared AI caching.

---

## 📊 System Architecture & Current Milestones

```mermaid
graph TD
    A["Student (Browser / Mobile PWA)"] -->|"Instant Static UI (Free CDN)"| B["Vercel / Cloudflare Pages ($0)"]
    A -->|"API Queries & Auth"| C["FastAPI Backend on Render / Koyeb ($0)"]
    C -->|"Stores Users, Bookmarks & Cached Notes"| D["Supabase PostgreSQL ($0 Free Tier)"]
    C -->|"Only for Live Doubts & Cache Misses"| E["Gemini 1.5 Flash API (Free Tier)"]
    
    subgraph Client-Side Local Engine [100% FREE - No Server Load]
        F["Analytics & Accuracy Tracker"]
        G["Weak Topics Mathematical Classifier"]
        H["Mock Test Timer, Evaluation & Marking Scheme (+4/-1)"]
        I["Formula Sheet & Mindmap Viewer"]
        J["PDF Export with Watermarking (jsPDF)"]
    end
    A --- Client-Side Local Engine
```

---

## ✅ Completed Milestones

1. **100% JEE Exclusive Focus:**
   * Streamlined all syllabus chapters, mock tests, and subject selectors exclusively to **JEE Main & Advanced** (Physics, Chemistry, Mathematics).
   * Fixed all ASI syntax issues, unhandled chat references, and user management errors.

2. **Global Shared AI Cache (Zero-Cost Engine):**
   * Implemented `AICache` model (`models.py`) with SHA-256 query hashing.
   * Cached requests return in **~10ms with 0 Gemini API calls**.
   * Any new response generated for one student is automatically cached for all future students.

3. **Tiered Monetization & Intelligence Model:**
   * **Free Tier:** AI answers for PYQ/Doubts deliver a concise 1-sentence answer/hint followed by a Pro upgrade prompt.
   * **Pro Tier (₹199/mo) & Annual Tier (₹1999/yr):** Unlocks complete step-by-step IIT-JEE derivations, common traps, and shortcuts.
   * Wrapped **Visual Mind Maps**, **Formula Sheets**, **Study Planner**, and **Analytics** with `<PremiumGate>`.

4. **Security & Secrets Vault:**
   * Centralized private keys in `backend/.env` (`DATABASE_URL`, `GEMINI_API_KEY`, `JWT_SECRET`, `RAZORPAY_KEY_*`).
   * Shielded frontend (`frontend/.env` contains only public `VITE_API_URL`).
   * Configured `.gitignore` to prevent any credentials from being committed to GitHub.

5. **Dual Database Engine:**
   * Seamless support for local SQLite (`app.db`) and cloud Supabase PostgreSQL via `psycopg2-binary` and connection pooling.

---

## 🎯 Next Execution Phases

### Phase 1: Supabase Live Cloud Integration
* [x] **Connection Verification:** Supabase PostgreSQL connection URI connected and active in `backend/.env`.
* [x] **Automatic Schema Migration:** All 8 tables (`users`, `ai_cache`, `mock_test_scores`, `pyq_attempts`, `notes`, `feedbacks`, `notifications`, `document_chunks`) verified in Supabase PostgreSQL.
* [x] **Remote Knowledge Seeding:** `seed_knowledge_bank.py` and `seed_all_chapters.py` successfully executed against live Supabase instance.

### Phase 2: Expanded Knowledge Pre-Seeding (Full Chapter Pre-Warming) — COMPLETE
* [x] **619 Total Cached Assets Pre-Seeded in Supabase:**
  * **301 Formula Sheet Entries:** Formulas, derivations, NTA traps, and speed shortcuts.
  * **161 Short Notes Entries:** 10-minute rapid revision summaries for every chapter.
  * **101 Visual Mind Map Entries:** Color-coded hierarchical concept trees (valid JSON).
  * **55 Mock Question Sets:** Authentic practice problems with options and step-by-step solutions.
  * All 23 Physics, 17 Chemistry, and 15 Mathematics chapters pre-cached for zero-latency, zero-cost student queries.

### Phase 3: Zero-Cost Cloud Deployment Pipeline
* [ ] **Frontend Deployment (Vercel):**
  * Root directory: `frontend/`
  * Build command: `npm run build`
  * Output directory: `dist`
  * Add `vercel.json` rewrite rule to support React Router single-page navigation without 404 errors.
* [ ] **Backend Deployment (Render.com / Koyeb):**
  * Environment: Python 3.11+
  * Build command: `pip install -r requirements.txt` or `uv sync`
  * Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
  * Add backend environment variables (`DATABASE_URL`, `GEMINI_API_KEY`, `JWT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
* [ ] **Keep-Alive Heartbeat:** Set up a free 10-minute cron ping (via Cron-job.org) to `/api/health` to eliminate cold starts on free hosting.

### Phase 4: Distribution, Viral Loops & Monetization Playbook
* [ ] **PWA One-Click Install:** Allow students to install the web app on Android/iOS home screens for free without app store developer fees.
* [ ] **Watermarked PDF Sharing:** Include `Generated via JEE Genius AI (jeegenius.ai) — 100% Free AI JEE Platform` watermark on all downloaded formula sheets.
* [ ] **Daily Streak & Mock Leaderboard:** Engage aspirants with daily 8:00 AM problem-solving streaks.

---

## 🔒 Security & Verification Plan

### Automated Build Verification
* Frontend compilation check: `npm run build` in `frontend/` (Verified: 0 errors).
* Database connectivity check: `python -c "from database import engine; print(engine.url)"` in `backend/`.

### Manual User Verification
1. Log in on `jee-genius-ai.vercel.app` with student or admin account.
2. Verify that formula sheets and mind maps load instantly from cache.
3. Verify that free accounts receive one-sentence answers and upgrade prompts for detailed derivations.
4. Verify that Razorpay modal opens with the correct pricing upon clicking "Upgrade".
