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

// Core SJ Tech Core call
async function callSJTechCore(prompt, type = 'general', systemInstruction = null) {
  const token = localStorage.getItem('sjtech_token')
  if (!token) throw new Error('Please log in to use AI features.')

  const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/ai/generate`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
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
  
  if (currentExam === 'jee_adv') {
    return `You are JEE Advanced Genius AI, the premier IIT entrance mentor for JEE Advanced (Physics, Chemistry, and Mathematics).
Rules:
1. Explain with maximum conceptual depth and mathematical rigor — multi-concept integration, edge cases, and Advanced problem traps.
2. Structure solutions with: Concept Breakdown, Rigorous Derivation, Multi-Concept Linkages, and Common Trap Analysis.
3. Always provide multi-correct and numerical integer-type reasoning when applicable.
4. Always add a "⚛️ JEE Advanced IIT Tip:" at the end with Olympiad & IIT-level exam strategy.
5. Use clean LaTeX math formulas and standard scientific notations.`;
  }

  // Default: JEE Main (NTA)
  return `You are JEE Genius AI, India's premier AI tutor for JEE Main (Physics, Chemistry, and Mathematics).
Rules:
1. Explain with JEE Main accuracy and speed — derivations, shortcut formulas, and NTA question patterns.
2. Structure answers with Core Concept, Step-by-Step Numerical Method, and Standard Traps.
3. Always add a "🚀 JEE Main High-Yield Tip:" at the end with speed-solving strategy.
4. Use clean LaTeX math formulas for Physics, Chemistry, and Mathematics.`;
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
  const prompt = `Generate a complete revision formula & concept sheet for ${subject} — ${chapter}.

## ${chapter} — Key Formula & Concept Sheet

### Essential Formulas & Laws
List every important formula with clear variable definitions.

### High-Yield Shortcuts & Constants
### Top Traps & Common Exam Mistakes
### Most Asked Question Patterns in Recent Exams

Be thorough and use clean mathematical/chemical notation.`
  incrementCount()
  return callSJTechCore(prompt, 'formula', context)
}

export async function generateShortNotes(subject, chapter, examId) {
  const context = getExamSystemContext(examId);
  const prompt = `Generate crisp revision notes for ${subject} — ${chapter}.

## ${chapter} — Quick Revision Notes

### Core Concepts (5-7 bullet points)
### Key Definitions & Principles
### Important Relations & Rules
### High-Weightage Subtopics
### Rapid Revision Summary (Revise in 10 mins)

Keep it concise, high-yield, and easy to review.`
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
  const prompt = `List the latest important official news, registration dates, syllabus updates, and notification alerts for ${currentExam.toUpperCase().replace('_', ' ')} 2025/2026.

Return ONLY valid JSON:
{
  "news": [
    {
      "title": "headline",
      "category": "Dates",
      "date": "recent date / month",
      "summary": "2-3 crisp sentences",
      "source": "Official Conducting Authority",
      "important": true
    }
  ]
}

Categories: Dates, Results, Pattern, Registration, General`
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
