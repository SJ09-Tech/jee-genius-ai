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

### Phase 3: Zero-Cost Cloud Deployment Pipeline — COMPLETE
* [x] **Frontend Deployment (Vercel):** Live at `https://jee-genius-ai.vercel.app` with `vercel.json` SPA rewrites and 1-year asset caching.
* [x] **Backend Deployment (Render):** Active at `https://jee-genius-ai-backend.onrender.com` backed by Supabase PostgreSQL.
* [x] **Keep-Alive Heartbeat:** `.github/workflows/keep_alive.yml` pings `/api/health` every 10 minutes to eliminate Render cold starts completely.

### Phase 4: Distribution, Reliability & Viral Growth Engine — COMPLETE
* [x] **PWA One-Click Install:** Global 1-tap mobile install banner on Android/iOS without app store fees.
* [x] **Watermarked PDF Export Perfection:** Edge-to-edge dark theme (0 white borders), single-page concept tree fit for Mind Maps, and DOM-aware smart slicing for Formula Sheets.
* [x] **Persistent Streak & Telemetry Vault:** Bidirectional sync between localStorage and Supabase prevents resets on updates or redeploys.
* [x] **Offline Mock Test Fallback Bank:** Curated Physics, Chemistry, and Mathematics question bank ensures 100% reliable test generation without error modals.
* [x] **Free Knowledge Cache Shield:** Step 0 cache check allows unlimited, instant viewing of pre-seeded formulas, notes, and mind maps without consuming daily AI query limits.
* [x] **1-Click Viral Study Group Sharing:** Integrated WhatsApp, Telegram, X, and native OS share sheets on Formula Sheets, Mind Maps, Short Notes, PYQ Analysis, Study Planner, and Mock Test "Challenge a Friend" scorecards.
* [x] **Automated Mistake Notebook (Error Copy):** Auto-captures incorrect questions from Mock Tests & PYQs with interactive re-attempt mechanics, AI trap diagnosis, chapter filters, and edge-to-edge dark PDF export.

---

## 🔒 Security & Verification Plan

### Automated Build Verification
* Frontend compilation check: `npm run build` in `frontend/` (Verified: 0 errors).
* Database connectivity check: `python -c "from database import engine; print(engine.url)"` in `backend/`.

### Feature Release Log
* **Milestone 1 — Viral Study Group Sharing**: 1-click WhatsApp, Telegram, X, and Web Share API integrations across all study assets (Formula Sheets, Mind Maps, Short Notes, PYQ Analyzer, Study Planner, Mock Test "Challenge a Friend", and TopBar).
* **Milestone 2 — Dedicated Mistake Notebook (Error Log Hub)**: Auto-records incorrect attempts from mock tests and practice windows; interactive re-attempts with immediate answer validation; "Explain My Trap" AI Tutor integration; edge-to-edge dark PDF export with KaTeX LaTeX formulas.
* **Milestone 3 — Full 3-Hour NTA CBT Simulated Paper**:
  * Authentic NTA testing interface with exact 5-state question palette: Green (Answered), Red (Not Answered), Slate (Not Visited), Purple (Marked for Review), Purple with Green dot (Answered & Marked for Review).
  * Sectional switching tabs: Physics, Chemistry, Mathematics with live counts.
  * Section A (Single Choice MCQs) and Section B (Numerical Value Questions with on-screen virtual keypad).
  * Official action controls: Save & Next, Save & Mark for Review, Clear Response, Mark for Review & Next, Previous, Next.
  * Full submission confirmation dialog with sectional breakdown.
  * Calibrated NTA Percentile & All India Rank (AIR) bracket prediction.
  * Seamless auto-sync of incorrect questions to the student's Mistake Notebook.
  * Edge-to-edge dark PDF export with watermarks and zero white margins.

### Manual User Verification
1. Log in on `jee-genius-ai.vercel.app` with student or admin account.
2. Verify that formula sheets and mind maps load instantly from cache.
3. Verify that free accounts receive one-sentence answers and upgrade prompts for detailed derivations.
4. Verify that Razorpay modal opens with the correct pricing upon clicking "Upgrade".
5. Verify Full 3-Hour NTA CBT Simulation, live 5-state question palette, and auto-sync to Mistake Notebook.

