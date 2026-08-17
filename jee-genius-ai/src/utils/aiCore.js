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
async function callSJTechCore(prompt, type = 'general') {
  const token = localStorage.getItem('sjtech_token')
  if (!token) throw new Error('Please log in to use AI features.')

  const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/ai/generate`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ prompt, type }),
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

// ── JEE system context ───────────────────────────────────────
const JEE_CONTEXT = `You are JEE Genius AI, India's best AI tutor for JEE Mains and JEE Advanced.

Rules:
1. Explain only at JEE level — not too basic, not beyond syllabus
2. Use clear, simple English
3. Always add a "JEE Tip:" at the end with exam strategy
4. Keep responses structured with headers and bullet points
5. For Physics: Mechanics, Electrodynamics, Modern Physics, Thermodynamics, Optics, SHM, Waves
6. For Chemistry: Physical (Mole Concept, Ionic Equilibrium, Atomic Structure), Organic, Inorganic
7. For Maths: Calculus, Vectors & 3D, Algebra, Trigonometry, Coordinate Geometry
8. Never go outside JEE/NCERT syllabus

`

// ── Exported AI functions (no apiKey param — all use env var) ─
export async function askJEETutor(userMessage, history = []) {
  const historyText = history.slice(-6)
    .map(m => `${m.role === 'user' ? 'Student' : 'JEE Genius AI'}: ${m.content}`)
    .join('\n')
  const prompt = `${JEE_CONTEXT}\nConversation:\n${historyText}\n\nStudent: ${userMessage}\n\nAnswer:`
  incrementCount()
  return callSJTechCore(prompt, 'tutor')
}

export async function generateFormulaSheet(subject, chapter) {
  const prompt = `${JEE_CONTEXT}
Generate a complete JEE formula sheet for ${subject} — ${chapter}.

## ${chapter} — JEE Formula Sheet

### Key Formulas
List every important formula with name, then formula.

### Important Constants (if applicable)
### Quick Memory Tips
### Most Asked Formula Types in JEE (last 5 years)

Be exhaustive. Use proper mathematical notation.`
  incrementCount()
  return callSJTechCore(prompt)
}

export async function generateShortNotes(subject, chapter) {
  const prompt = `${JEE_CONTEXT}
Generate crisp JEE revision notes for ${subject} — ${chapter}.

## ${chapter} — Quick Revision Notes

### Core Concepts (5-7 bullet points)
### Key Definitions
### Important Relations & Rules
### Common Mistakes in JEE
### High-Weightage Subtopics
### JEE Question Pattern

Keep it concise — student should revise in 10 minutes.`
  incrementCount()
  return callSJTechCore(prompt)
}

export async function generateMindMap(topic) {
  const prompt = `${JEE_CONTEXT}
Create a JEE mind map for: "${topic}"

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

export async function analyzePYQPattern(subject, chapter) {
  const prompt = `${JEE_CONTEXT}
Analyze JEE PYQ pattern for ${subject} — ${chapter} (2015–2024).

## PYQ Analysis: ${chapter}

### Year-wise Question Count
| Year | JEE Mains | JEE Advanced |
(fill real data)

### Most Frequently Asked Topics (ranked)
### Question Type Distribution (percentages)
### Difficulty Level Analysis
### Predicted Topics for Next JEE
### 3 Example Past Questions
### Strategy to Maximize Marks`
  incrementCount()
  return callSJTechCore(prompt)
}

export async function generateMockQuestions(subject, chapter, count = 10) {
  const prompt = `${JEE_CONTEXT}
Generate ${count} JEE-style questions for ${subject} — ${chapter}.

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
      "topic": "subtopic name"
    }
  ]
}

Mix single/multiple/integer types. Mix difficulties. Return ONLY JSON.`
  incrementCount()
  const raw = await callSJTechCore(prompt, 'mock')
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse questions')
  return JSON.parse(match[0])
}

export async function fetchLatestJEENews() {
  const prompt = `List the latest important JEE Mains and JEE Advanced 2025 news and updates.

Return ONLY valid JSON:
{
  "news": [
    {
      "title": "headline",
      "category": "Dates",
      "date": "approximate date",
      "summary": "2-3 sentences",
      "source": "NTA Official",
      "important": true
    }
  ]
}

Categories: Dates, Results, Pattern, Registration, General`
  const raw = await callSJTechCore(prompt)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return { news: [] }
  return JSON.parse(match[0])
}

export async function generateYearlyPYQs(subject, year) {
  const prompt = `${JEE_CONTEXT}
Generate 5 actual JEE Mains Previous Year Questions (PYQs) for ${subject} from the year ${year}.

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
      "topic": "subtopic name",
      "year": "${year}"
    }
  ]
}

Ensure the questions are highly accurate to the real ${year} JEE papers. Return ONLY JSON.`
  incrementCount()
  const raw = await callSJTechCore(prompt)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse questions')
  return JSON.parse(match[0])
}
