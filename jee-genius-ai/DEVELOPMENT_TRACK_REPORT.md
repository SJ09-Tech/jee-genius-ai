# 🚀 JEE GENIUS AI - MASTER DEVELOPMENT TRACK REPORT

**Project:** JEE Genius AI (Node.js / React Stack)
**Objective:** A highly scalable, revenue-generating SaaS platform specifically built for JEE Main & Advanced preparation using AI.
**Status:** Active Development
**Rule:** *Every single line change, feature added, and architectural decision made from Day 1 must be documented here. This file is the single source of truth for the entire lifecycle.*

---

## 🏗️ PART 1: ARCHITECTURE & FOUNDATION

### 1. Technology Stack Selection
*   **Frontend:** React.js (Vite) for lightning-fast rendering.
*   **Styling:** Tailwind CSS + Custom CSS (Glassmorphism design).
*   **Backend:** Node.js with Express.js for scalable API routing.
*   **Database:** SQLite (initially) migrated to **Sequelize ORM** for enterprise-grade schema management.
*   **AI Engine:** Google Gemini (gemini-2.0-flash-exp) for high-speed, cost-effective reasoning.

### 2. Database Schema (Sequelize Migration)
*   **Users Table:** Stores `id`, `name`, `email`, `password` (bcrypt hashed), `isAdmin` (boolean), `plan` ('free', 'pro', 'annual'), `planExpiresAt`.
*   **Subscriptions Table:** Tracks Razorpay `subscription_id`, `plan_id`, `status` (active/cancelled), `startDate`, `endDate`.
*   **PaymentHistory Table:** Tracks every transaction, `amount`, `currency`, `status` (captured/failed), `order_id`, `payment_id`.
*   **MockTestScores Table:** Tracks user performance (`subject`, `chapter`, `score`, `accuracy`, `timeTaken`).
*   **Bookmarks Table:** Saves difficult PYQs for later revision.

---

## 🛠️ PART 2: CORE FEATURES DEVELOPED

### 1. Authentication System (`server/middleware/auth.js`)
*   **JWT Implementation:** Created stateless authentication. When a user logs in, a JWT token is generated and signed with `JWT_SECRET`.
*   **Middleware:** The `verifyToken` middleware intercepts protected routes, extracts the Bearer token, decodes it, and attaches `req.user`.

### 2. The AI Tutor Engine (`server/routes/ai.js`)
*   **Gemini Integration:** Wired up `@google/generative-ai`.
*   **System Prompting:** Enforced strict JEE-context prompting so the AI acts exclusively as an IIT JEE expert.
*   **Rate Limiting & Cost Control:** Restricted AI endpoint spam to protect API quotas.

### 3. Revenue & Subscription Infrastructure (`server/routes/payments.js`)
*   **Razorpay Integration:** Set up the Razorpay SDK to handle Indian payments.
*   **Subscription Creation:** Created routes to generate subscription links for the ₹299/mo (Pro) and ₹2499/yr (Annual) plans.
*   **Webhook Listener:** Implemented the `/webhook` endpoint to automatically update a user's `plan` to 'pro' when Razorpay successfully captures a payment.
*   **Premium Wrapping:** Created `wrap_premium2.cjs` to logically lock free users out of advanced features (like AI Mock Tests).

### 4. Admin Revenue Dashboard (`src/pages/AdminRevenue.jsx`)
*   **MRR & ARR Analytics:** Built a frontend dashboard that calculates Monthly Recurring Revenue (MRR) and Annual Run Rate (ARR) based on active subscribers.
*   **User Management:** Admin table to view all signed-up users, their current plans, and the ability to manually override/upgrade plans.

### 5. Frontend Interactive Features
*   **Practice Window (`PracticeWindow.jsx`):** Developed the interface where students take mock tests, complete with a timer, question navigation, and real-time score calculation.
*   **Bookmarks (`Bookmarks.jsx`):** A dedicated page where students can review questions they flagged as difficult.
*   **Mind Maps (`MindMap.jsx`):** Visual learning tool interface for chapter breakdowns.

---

## 🐛 PART 3: CRITICAL BUG FIXES & OPTIMIZATIONS

### 1. Database Locking Issue ("database is locked")
*   **The Bug:** SQLite was crashing under concurrent read/write requests (e.g., saving a mock test while fetching user data).
*   **The Fix:** Enabled **WAL (Write-Ahead Logging)** mode in SQLite via Sequelize configuration to allow simultaneous reading and writing.

### 2. Admin Login Failure
*   **The Bug:** The user reported "not letting me log in admin".
*   **The Fix:** Ensured that the backend JWT generation correctly includes the `isAdmin` flag in the payload, and that the frontend routes accurately check this flag before redirecting to the `/admin` dashboard.

---

## 🚀 PART 4: ROADMAP & FUTURE RECORDS (TO-DO)

*(All future changes will be logged below this point)*

1.  **AI Cache Implementation:** We need to implement semantic caching on `ai.js` so repeated questions do not consume Gemini API tokens.
2.  **NCERT Deep Dive:** Fully integrate the `ncert.js` route to fetch exact syllabus content to augment the AI's knowledge (RAG).
3.  **Production Deployment:** Prepare Dockerfile and environment variables for deployment to AWS/Render/Vercel.

---
*Document initialized and locked as the Master Track Report.*

## 🐍 PART 5: ARCHITECTURAL PIVOT - PYTHON MIGRATION (CURRENT PHASE)

*   **Decision:** Migrated the backend from Node.js (Express) to Python (FastAPI). This decision was made to better align with the founder's learning path (Python) and to provide a native, industry-standard foundation for future AI integrations (like LangChain, TensorFlow, etc).
*   **The "Lift and Shift":** 
    *   The React frontend remains 100% unchanged.
    *   The old Node.js backend was preserved and renamed to `server-node-legacy`.
    *   A new `python-backend` directory was created using `uv` (the ultra-fast Python package manager).
*   **Database Translation:** 
    *   Migrated from Sequelize ORM to **SQLAlchemy ORM**.
    *   Created `models.py` maintaining the exact schema (`User`, `MockTestScore`, etc.) to ensure a seamless transition. A new fresh SQLite `app.db` was instantiated.
*   **Authentication Engine:** 
    *   Migrated from `jsonwebtoken` + `bcryptjs` to `python-jose` + `passlib[bcrypt]`.
    *   Created `routers/auth.py` with Pydantic models (`UserCreate`, `UserLogin`) to enforce strict API typing.
*   **AI Engine & Security Middleware:** 
    *   Created `routers/ai.py` utilizing the `google-generativeai` Python SDK.
    *   Migrated the `wrap_premium2.cjs` logic into a FastAPI Dependency located in `security.py` (`verify_premium_user`).
    *   This dependency intercepts requests at the route level, automatically blocking non-premium users from accessing Gemini.
*   **Payments Integration:** 
    *   Migrated the Razorpay integration into `routers/payments.py` using the official Razorpay Python SDK.
*   **Educational Focus:** Every new Python file is heavily annotated with multiline comments comparing the Python concepts to their Node.js equivalents, serving as a direct learning resource for the founder.

## 🧹 PART 6: REPOSITORY RESTRUCTURING (MONOREPO)

*   **Decision:** The project structure was historically scattered with React files at the root level and backend files nested inside a directory. To keep the project clean, scalable, and simple for the founder, the entire repository was restructured into a strict Monorepo format.
*   **Structure:**
    *   `frontend/`: The dedicated directory for all React code, configurations (`package.json`, `.env`), and Node modules.
    *   `backend/`: The dedicated directory for all Python FastAPI code, configurations, and SQLite databases (previously named `python-backend`).
*   **Startup Mechanism:** The old `run_python_stack.bat` was deleted and replaced with a unified `run_stack.bat` placed at the root level which correctly navigates into both directories to spin up both the Vite dev server and the Uvicorn server simultaneously.

## 🎯 PART 7: PYQ LIVE EXAM ENGINE FIX & 100% UPTIME ARCHITECTURE

*   **Problem Identified:**
    *   Students encountered freezing or crashes when navigating to or starting the "Live PYQ Exam" practice mode.
    *   **Bug 1 (`Dashboard.jsx`):** On line 80, the daily challenge fetch attempted to use `apiBase` which was undefined instead of `API_BASE_URL`, throwing an unhandled `ReferenceError` that hung React's event loop.
    *   **Bug 2 (`backend/routers/ai.py`):** The promotional free-tier banner string was inadvertently appended to the system prompt when requesting `req_type == 'pyq'`, which disrupted Gemini's JSON schema compliance and caused a `JSONDecodeError`.
    *   **Bug 3 (`PracticeWindow.jsx`):** `navigate` was omitted from the `useApp()` hook destructuring, causing an unhandled reference exception when free students clicked the "Unlock Full Solution" button.
*   **Architectural Upgrades:**
    *   **100% Resilience Offline Fallback (`getFallbackPYQs` in `aiCore.js`):** Built an authentic, verified database of 15 JEE Main & Advanced questions across Physics, Chemistry, and Mathematics complete with full LaTeX mathematical equations and step-by-step solutions. If the Gemini AI API ever hits rate-limiting, network timeouts, or schema errors, the engine seamlessly loads these questions without failing or showing an error to the student.
    *   **Regex Markdown Code-Fence Stripping (`ai.py`):** Added a pre-processing step that scrubs markdown code blocks (` ```json `) from Gemini's raw responses before JSON parsing.
    *   **Comprehensive E2E Verification:** Automated browser testing confirmed seamless subject switching (Physics, Chemistry, Maths), year selection (2015–2026), instant answer validation, real-time score computation, and navigation between questions.

## 📱 PART 8: MOBILE RESPONSIVENESS & PWA INSTALL ENGINE

*   **Objective:** Optimize the entire platform for India's 85%+ mobile student user base without requiring Play Store distribution fees.
*   **Key Implementations:**
    *   **PWA Install Engine (`InstallPrompt.jsx`):**
        *   Intercepts `beforeinstallprompt` on Android Chrome for 1-tap native installation directly from the browser.
        *   Provides guided step-by-step iOS Safari visual prompt ("Tap Share $\rightarrow$ Add to Home Screen").
        *   Integrated a persistent **"Install App [PWA]"** action into the sidebar drawer with custom device icon and PWA status badge.
    *   **Mobile Touch & Layout Ergonomics (`index.css`):**
        *   Enforced minimum 16px font size on inputs to permanently eliminate unwanted auto-zooming on iOS devices.
        *   Configured horizontal momentum scrolling (`-webkit-overflow-scrolling: touch`) on KaTeX display formulas, preventing equations from breaking mobile viewport boundaries.
        *   Adjusted `.page-body` padding with `calc(80px + env(safe-area-inset-bottom, 0px))` ensuring zero overlap with the fixed mobile bottom bar across modern notch/home-bar phones.
        *   Updated `PracticeWindow.jsx` with an auto-fit responsive grid (`repeat(auto-fit, minmax(130px, 1fr))`) for subject buttons.
    *   **Automated Mobile Verification:** End-to-end simulated mobile browser audit (412px x 850px) verified zero horizontal overflow, seamless drawer transitions, responsive touch targets, and full LaTeX rendering fidelity.

## 💰 PART 9: REVENUE-MAXIMIZING FREEMIUM ARCHITECTURE & PAYWALL ENGINE

*   **Objective:** Maximize Monthly Recurring Revenue (MRR) through a calibrated "Hook $\rightarrow$ Habit $\rightarrow$ Paywall" product matrix.
*   **Key Implementations:**
    *   **High-Converting Paywall Engine (`PremiumGate.jsx`):**
        *   Replaced generic access block with an interactive, high-converting paywall card.
        *   Displays transparent pricing cards: **Monthly Pro (₹199/mo · ₹6.6/day)** and **Full Year Pass (₹1,499/yr · Save 37%)**.
        *   Included social proof banner (*"Join 2,400+ Serious Aspirants Cracking JEE"*) and a 5-point feature checklist.
        *   Direct 1-tap call-to-action button: *"Upgrade to Pro — ₹199 $\rightarrow$"*.
    *   **Freemium Product Division Refinements:**
        *   **Unlocked Formula Sheets (`Sidebar.jsx`):** Removed artificial premium locks from formula sheets to empower word-of-mouth student sharing.
        *   **Gated High-Value Analytics (`Analytics.jsx`, `StudyPlanner.jsx`, `WeakTopics.jsx`, `MindMap.jsx`):** Protected deep performance diagnostic tools behind `PremiumGate`.
        *   **Dynamic Daily AI Limit Banner (`QueryLimitBanner.jsx`):** Dynamically reflects 10 daily queries with clear ₹199 upgrade CTA when limit is reached.
    *   **Automated Verification:** Verified in browser that visiting premium routes as a free student seamlessly presents the paywall and redirects to the payment settings screen on tap.



