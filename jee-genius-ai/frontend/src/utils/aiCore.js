// SJ Tech Core AI utility — API key is OWNER's environment variable
// Students never need to enter an API key — they just subscribe to a plan

// ── Plan limits ──────────────────────────────────────────────
export const PLANS = {
  free: { queriesPerDay: 10, label: 'Free Plan', mockQs: 3 },
  pro: { queriesPerDay: Infinity, label: 'Pro Plan', mockQs: 20 },
  annual: { queriesPerDay: Infinity, label: 'Annual Plan', mockQs: 20 },
}

export function getTodayCount() {
  const today = new Date().toDateString()
  const stored = JSON.parse(localStorage.getItem('jg_usage') || '{}')
  if (stored.date !== today) return 0
  return stored.count || 0
}

export function incrementCount() {
  const today = new Date().toDateString()
  const stored = JSON.parse(localStorage.getItem('jg_usage') || '{}')
  const count = stored.date === today ? (stored.count || 0) + 1 : 1
  localStorage.setItem('jg_usage', JSON.stringify({ date: today, count }))
}

export function canQuery(plan = 'free') {
  const limit = PLANS[plan]?.queriesPerDay ?? 5
  if (limit === Infinity) return true
  return getTodayCount() < limit
}

import { API_BASE_URL, getAuthHeaders, getAuthToken } from './apiConfig'

// Core SJ Tech Core call
async function callSJTechCore(prompt, type = 'general', systemInstruction = null) {
  if (!getAuthToken()) throw new Error('Please log in to use AI features.')

  const res = await fetch(`${API_BASE_URL}/api/ai/generate`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ prompt, type, systemInstruction }),
  })

  const data = await res.json()
  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('LIMIT_REACHED')
    }
    throw new Error(data.error || 'AI service error')
  }

  return data.text || 'No response.'
}

// ── JEE System Context Generator ─────────────────────────────────────────────
export function getExamSystemContext(examId) {
  const currentExam = examId || (typeof window !== 'undefined' ? localStorage.getItem('jg_selected_exam') : 'jee_main') || 'jee_main';
  
  const commonFormattingRules = `
CRITICAL MATHEMATICAL & LINE FORMATTING RULES:
1. ALWAYS format key and standalone mathematical equations on their OWN line using display math $$ ... $$. Never cram formulas into single continuous sentences.
2. Put blank lines before and after every display equation ($$ ... $$) and between bullet points.
3. In lists, give EACH formula its own distinct bullet point line. Never combine multiple formulas into one paragraph.
4. Clearly define variables on a new line beneath each equation (e.g., "*Where: $m$ = mass, $v$ = velocity*").
5. Use standard LaTeX syntax: \\frac{a}{b}, \\sqrt{x}, \\int, \\sum, \\vec{v}, \\rho, \\lambda.`;

  if (currentExam === 'jee_adv') {
    return `You are JEE Advanced Genius AI, the premier IIT entrance mentor for JEE Advanced (Physics, Chemistry, and Mathematics).
Rules:
1. Explain with maximum conceptual depth and mathematical rigor — multi-concept integration, edge cases, and Advanced problem traps.
2. Structure solutions with: Concept Breakdown, Rigorous Derivation, Multi-Concept Linkages, and Common Trap Analysis.
3. Always provide multi-correct and numerical integer-type reasoning when applicable.
4. Always add a "⚛️ JEE Advanced IIT Tip:" at the end with Olympiad & IIT-level exam strategy.
${commonFormattingRules}`;
  }

  // Default: JEE Main (NTA)
  return `You are JEE Genius AI, India's premier AI tutor for JEE Main (Physics, Chemistry, and Mathematics).
Rules:
1. Explain with JEE Main accuracy and speed — derivations, shortcut formulas, and NTA question patterns.
2. Structure answers with Core Concept, Step-by-Step Numerical Method, and Standard Traps.
3. Always add a "🚀 JEE Main High-Yield Tip:" at the end with speed-solving strategy.
${commonFormattingRules}`;
}

// ── Exported AI functions (dynamically calibrated to active exam) ─────────────
export async function askJEETutor(userMessage, history = [], examId) {
  const context = getExamSystemContext(examId);
  const historyText = history.slice(-6)
    .map(m => `${m.role === 'user' ? 'Student' : 'AI Tutor'}: ${m.content}`)
    .join('\n')
  const prompt = historyText ? `Conversation History:\n${historyText}\n\nStudent Question: ${userMessage}` : userMessage
  incrementCount()
  return callSJTechCore(prompt, 'tutor', context)
}

export async function generateFormulaSheet(subject, chapter, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Generate a complete, beautifully spaced revision formula & concept sheet for ${subject} — ${chapter}.

## ${chapter} — Key Formula & Concept Sheet

### Essential Formulas & Laws
For every formula:
- **[Formula Name]**: Brief concept description.
- Display equation on its OWN line:
$$
[Formula]
$$
- *Where: $var_1$ = ..., $var_2$ = ...*
- Constraints / conditions when applicable.

### High-Yield Shortcuts & Constants
Put each shortcut on its own separate bullet point with blank lines in between.

### Top Traps & Common Exam Mistakes
Highlight units, sign conventions, and calculation traps as clear distinct points.

### Most Asked Question Patterns in Recent Exams

Formatting: Leave an empty line between each bullet point and equation block so it is clean, spaced, and easy to read.`
  incrementCount()
  return callSJTechCore(prompt, 'formula', context)
}

export async function generateShortNotes(subject, chapter, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Generate crisp, beautifully structured revision notes for ${subject} — ${chapter}.

## ${chapter} — Quick Revision Notes

### Core Concepts (5-7 clear bullet points)
### Key Definitions & Principles
### Important Relations & Rules
For each relation:
1. **[Relation / Law Name]**: 1-sentence explanation.
2. Display formula on its own line:
$$
[equation]
$$
3. *Where: [variable definitions]*

### Molecular / Numerical Formulas
Put every formula on its own distinct bullet point. Do NOT bunch formulas into single lines.

### High-Weightage Subtopics & Traps
### Rapid Revision Summary (Revise in 10 mins)

Formatting: Leave blank lines between points and formulas so they are comfortable to read.`
  incrementCount()
  return callSJTechCore(prompt, 'notes', context)
}


export async function generateMindMap(topic, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Create an exam-calibrated visual mind map for: "${topic}"

Return ONLY valid JSON, no extra text:
{
  "center": "${topic}",
  "branches": [
    {
      "name": "Branch Name",
      "color": "#hexcolor",
      "leaves": ["leaf1", "leaf2", "leaf3", "leaf4"]
    }
  ]
}

4-6 branches, each with 3-5 leaves. Colors: #6366f1, #10b981, #f59e0b, #ef4444, #06b6d4, #8b5cf6`
  incrementCount()
  const raw = await callSJTechCore(prompt)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse mind map')
  return JSON.parse(match[0])
}

export async function analyzePYQPattern(subject, chapter, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Analyze the real Previous Year Question (PYQ) pattern for ${subject} — ${chapter} (last 10 years).

## PYQ Pattern & Weightage Analysis: ${chapter}

### Year-wise Question Frequency & Trend
(Provide realistic question distribution table for recent years)

### Most Frequently Tested Subtopics & Concepts (Ranked by frequency)
### Question Pattern & Format Breakdown (Single choice, Numerical, Diagram-based, Assertion-Reason)
### Difficulty Level Distribution (Easy, Medium, Hard percentages)
### Predicted High-Probability Subtopics for Upcoming Exam
### 2-3 High-Yield Example Questions with Shortcuts
### Master Revision Strategy to Score Maximum Marks`
  incrementCount()
  return callSJTechCore(prompt, 'pyq-analysis', context)
}

export async function generateMockQuestions(subject, chapter, count = 10, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Generate ${count} authentic, exam-standard questions for ${subject} — ${chapter}.

Return ONLY valid JSON:
{
  "questions": [
    {
      "id": 1,
      "type": "single",
      "question": "Full question text",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "A",
      "solution": "Step-by-step solution (If user is on FREE plan, output exactly: 'Upgrade to Premium for step-by-step solutions.')",
      "marks": 4,
      "negative": -1,
      "difficulty": "medium",
      "topic": "${chapter}"
    }
  ]
}

Ensure questions match the exact syllabus and pattern of this exam. Return ONLY JSON.`
  incrementCount()
  const raw = await callSJTechCore(prompt, 'mock', context)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse questions')
  return JSON.parse(match[0])
}

export async function fetchLatestExamNews(examId = 'jee_main') {
  const currentExam = examId || (typeof window !== 'undefined' ? localStorage.getItem('jg_selected_exam') : 'jee_main') || 'jee_main';
  const currentYear = new Date().getFullYear();
  const nextYear = currentYear + 1;
  const examTitle = currentExam === 'jee_adv' ? 'JEE Advanced' : 'JEE Main (NTA)';
  
  const prompt = `List the latest official notifications, alerts, and schedules for ${examTitle} strictly for the UPCOMING and ONGOING ${currentYear}/${nextYear} examination sessions.

CRITICAL RULES:
1. STRICTLY UPCOMING & ONGOING ONLY: Every single item must be about the upcoming or currently active exam session (upcoming Session 1, Session 2, registration windows, admit card releases, upcoming exam dates, syllabus circulars, and exam day rules).
2. NO PAST OR PREVIOUS EXAM SCHEDULES: Absolutely do NOT include any concluded, past years', expired, or archived schedules.
3. Every news item must include:
   - "title": Headline for the upcoming/ongoing event
   - "category": One of "Dates", "Registration", "Pattern", "Admit Card", "General"
   - "status": Either "Ongoing" (active right now) or "Upcoming" (scheduled for future date)
   - "date": Timeframe (e.g. "Upcoming: Jan ${currentYear}", "Active Now", "Upcoming: April ${currentYear}")
   - "summary": 2-3 crisp sentences explaining the official alert
   - "source": Official body (e.g. "NTA Official Notification", "JAB IIT Council", "NTA Information Bulletin")
   - "important": true or false

Return ONLY valid JSON:
{
  "news": [
    {
      "title": "JEE Main Session 1 Examination Schedule & Shift Timings",
      "category": "Dates",
      "status": "Upcoming",
      "date": "Upcoming: Jan ${currentYear}",
      "summary": "NTA conducts multi-shift CBT examination for Paper 1 (B.E./B.Tech) and Paper 2. Check portal for center reporting protocols.",
      "source": "NTA Official Notice",
      "important": true
    }
  ]
}`;
  const raw = await callSJTechCore(prompt, 'news')
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return { news: [] }
  return JSON.parse(match[0])
}

// Backward compatibility alias
export const fetchLatestJEENews = fetchLatestExamNews;

export async function generateYearlyPYQs(subject, year, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Generate 5 authentic Previous Year Questions (PYQs) for ${subject} from the year ${year}.

Return ONLY valid JSON:
{
  "questions": [
    {
      "id": 1,
      "type": "single",
      "question": "Full question text",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "A",
      "solution": "Step-by-step solution",
      "marks": 4,
      "negative": -1,
      "difficulty": "medium",
      "topic": "${subject} PYQ",
      "year": "${year}"
    }
  ]
}

Ensure the questions are strictly accurate to the real ${year} paper. Return ONLY JSON.`
  incrementCount()
  const raw = await callSJTechCore(prompt, 'pyq', context)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse questions')
  return JSON.parse(match[0])
}
