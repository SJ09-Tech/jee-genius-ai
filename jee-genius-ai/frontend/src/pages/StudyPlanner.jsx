import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { canQuery } from '../utils/aiCore'
import { downloadTextAsPDF } from '../utils/pdfExport'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { Brain, Calendar, Download, RefreshCw, Target, Clock, Zap } from 'lucide-react'
import { getSubjectsForExam, EXAMS_CONFIG } from '../utils/chapters'

const PREP_LEVELS = ['Beginner (Just started)', 'Intermediate (50% syllabus done)', 'Advanced (80%+ done)', 'Revision mode (Exam in <30 days)']
const FOCUS_HOURS = ['2-3 hours/day', '4-5 hours/day', '6-8 hours/day', '8+ hours/day']

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const COLORS = ['#0d9488', '#06b6d4', '#14b8a6', '#0f766e', '#2dd4bf', '#115e59', '#5eead4']

const EXAM_TARGET_OPTIONS = {
  jee_main: ['JEE Main 2026 Session 1', 'JEE Main 2026 Session 2', 'JEE Main 2027 (Dropper/Class 11)'],
  jee_adv: ['JEE Advanced 2026 (IIT Focus)', 'JEE Advanced 2027 (2-Year Target)']
}

export default function StudyPlanner() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const subjectsList = getSubjectsForExam(selectedExam)
  const examTargetsList = EXAM_TARGET_OPTIONS[selectedExam] || [`${examConfig?.name} 2026`, `${examConfig?.name} 2027`]

  const [examTarget, setExamTarget] = useState(examTargetsList[0])
  const [prepLevel, setPrepLevel] = useState('Intermediate (50% syllabus done)')
  const [hoursPerDay, setHoursPerDay] = useState('4-5 hours/day')
  const [weakSubjects, setWeakSubjects] = useState([])
  const [strongSubjects, setStrongSubjects] = useState([])
  const [studyPlan, setStudyPlan] = useState('')
  const [loading, setLoading] = useState(false)
  const [savedPlans, setSavedPlans] = useState([])
  const [activeWeek, setActiveWeek] = useState(0)

  useEffect(() => {
    const list = EXAM_TARGET_OPTIONS[selectedExam] || [`${examConfig?.name} 2026`]
    setExamTarget(list[0])
    setWeakSubjects([])
    setStrongSubjects([])
  }, [selectedExam, examConfig])

  const planStorageKey = `jg_study_plans_${selectedExam || 'jee_main'}`

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(planStorageKey) || '[]')
    setSavedPlans(saved)
    setStudyPlan(saved[0]?.full || '')
  }, [selectedExam, planStorageKey])

  const SUBJECTS = subjectsList

  const toggleSubject = (list, setList, subj) => {
    setList(prev => prev.includes(subj) ? prev.filter(s => s !== subj) : [...prev, subj])
  }

  const generatePlan = async () => {
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro.'); navigate('settings'); return }
    setLoading(true); setStudyPlan('')
    try {
      const token = localStorage.getItem('sjtech_token')
      const prompt = `You are an elite AI Study Planner specialized in ${examConfig?.name}. Generate a detailed, personalized 4-week preparation plan.

Student Profile:
- Target Exam: ${examTarget}
- Preparation Level: ${prepLevel}
- Daily Study Hours: ${hoursPerDay}
- Focus / Weak Subjects: ${weakSubjects.length ? weakSubjects.join(', ') : 'All subjects equally'}
- Strong Subjects: ${strongSubjects.length ? strongSubjects.join(', ') : 'None specified'}
- Target Score / Rank: ${user?.targetRank || 'Top 1% Percentile'}

Generate a structured 4-week study plan tailored for ${examConfig?.name}:

## 📅 Personalized ${examConfig?.name} Study Roadmap — ${examTarget}

### Week 1 — Core Foundation & High-Yield Weak Topic Mastery
| Day | Subject | Chapters/Topics | Hours | High-Yield Task |
(fill table with Mon–Sun for ${subjectsList.join(', ')})

### Week 2 — Advanced Concept Application & Numerical Drills
| Day | Subject | Chapters/Topics | Hours | High-Yield Task |

### Week 3 — Full Syllabus Revision & Speed Practice
| Day | Subject | Chapters/Topics | Hours | High-Yield Task |

### Week 4 — Mock Test Simulation & Final Consolidation
| Day | Subject | Chapters/Topics | Hours | High-Yield Task |

### 📌 High-Performance Daily Routine Template
Morning / Afternoon / Evening time-blocking for maximum retention.

### ⚡ Key Rules for Success & Emergency Catch-up Plan
5 strict rules tailored specifically for ${examConfig?.name}. Make it actionable and motivating.`

      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ prompt })
      })
      const data = await res.json()
      const planText = data.text || ''
      setStudyPlan(planText)

      // Save to local history
      const newPlan = {
        id: Date.now(),
        date: new Date().toLocaleDateString('en-IN'),
        examTarget,
        prepLevel,
        text: planText.slice(0, 200) + '…',
        full: planText
      }
      const updated = [newPlan, ...savedPlans].slice(0, 5)
      setSavedPlans(updated)
      localStorage.setItem(planStorageKey, JSON.stringify(updated))
      toast.success('Study plan generated!')
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  const download = () => {
    if (!studyPlan) return
    downloadTextAsPDF(studyPlan, `${examConfig?.name} Study Plan — ${examTarget}`, 'Study Planner', examTarget)
    toast.success('Downloading PDF…')
  }

  // Mini weekly calendar view
  const weekDays = DAYS.map((day, i) => ({
    day,
    subject: SUBJECTS[i % SUBJECTS.length],
    color: COLORS[i % COLORS.length],
    task: ['Concept Study', 'Problem Set', 'Mock Test', 'Revision', 'Formula Review', 'Full Paper', 'Rest + Light Review'][i],
    hours: [4, 5, 3, 4, 4, 6, 2][i]
  }))

  return (
    <div className="page-body" style={{ maxWidth: 1000 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📅 AI Study Planner</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
          Tell us your situation — AI builds your complete JEE study roadmap.
        </p>
      </div>

      {/* Config form */}
      <div className="card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>TARGET EXAM</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {examTargetsList.map(t => (
                <button key={t} onClick={() => setExamTarget(t)} style={{
                  padding: '0.35rem 0.75rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                  border: `1px solid ${examTarget === t ? 'var(--accent)' : 'var(--border)'}`,
                  background: examTarget === t ? 'rgba(13,148,136,0.15)' : 'transparent',
                  color: examTarget === t ? 'var(--accent)' : 'var(--text-secondary)',
                }}>{t}</button>
              ))}
            </div>
          </div>
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>DAILY STUDY HOURS</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {FOCUS_HOURS.map(h => (
                <button key={h} onClick={() => setHoursPerDay(h)} style={{
                  padding: '0.35rem 0.75rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                  border: `1px solid ${hoursPerDay === h ? '#10b981' : 'var(--border)'}`,
                  background: hoursPerDay === h ? 'rgba(16,185,129,0.15)' : 'transparent',
                  color: hoursPerDay === h ? '#10b981' : 'var(--text-secondary)',
                }}>{h}</button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>PREPARATION LEVEL</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {PREP_LEVELS.map(p => (
              <button key={p} onClick={() => setPrepLevel(p)} style={{
                padding: '0.35rem 0.85rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                border: `1px solid ${prepLevel === p ? '#f59e0b' : 'var(--border)'}`,
                background: prepLevel === p ? 'rgba(245,158,11,0.15)' : 'transparent',
                color: prepLevel === p ? '#f59e0b' : 'var(--text-secondary)',
              }}>{p}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
          {[
            { label: '🔴 WEAK SUBJECTS (needs more time)', list: weakSubjects, setList: setWeakSubjects, color: '#ef4444' },
            { label: '🟢 STRONG SUBJECTS (confident)', list: strongSubjects, setList: setStrongSubjects, color: '#10b981' },
          ].map(({ label, list, setList, color }) => (
            <div key={label}>
              <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {SUBJECTS.map(s => (
                  <button key={s} onClick={() => toggleSubject(list, setList, s)} style={{
                    flex: 1, padding: '0.5rem', borderRadius: 8, fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                    border: `2px solid ${list.includes(s) ? color : 'var(--border)'}`,
                    background: list.includes(s) ? `${color}15` : 'transparent',
                    color: list.includes(s) ? color : 'var(--text-muted)',
                  }}>{s.slice(0, 4)}</button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary btn-lg" style={{ flex: 1, justifyContent: 'center' }} onClick={generatePlan} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Generating your roadmap…</> : <><Brain size={18} /> Generate My Study Roadmap</>}
          </button>
          {studyPlan && (
            <button className="btn btn-secondary btn-lg" onClick={download} title="Download PDF">
              <Download size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Sample Weekly Calendar (always visible as preview) */}
      {!studyPlan && !loading && (
        <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar size={16} style={{ color: 'var(--accent)' }} />
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Sample Week Preview</span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>(Your plan will look like this)</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem' }}>
            {weekDays.map((d, i) => (
              <div key={i} style={{
                padding: '0.75rem 0.5rem', borderRadius: 10, textAlign: 'center',
                background: `${d.color}12`, border: `1px solid ${d.color}30`
              }}>
                <div style={{ fontWeight: 800, fontSize: '0.8rem', color: d.color, marginBottom: '0.3rem' }}>{d.day}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>{d.subject.slice(0, 4)}</div>
                <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{d.task}</div>
                <div style={{ fontSize: '0.68rem', color: d.color, fontWeight: 700, marginTop: '0.3rem' }}>{d.hours}h</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="card" style={{ padding: '2rem' }}>
          {[95, 70, 85, 60, 90, 75, 55, 80].map((w, i) => (
            <div key={i} className="skeleton" style={{ height: i % 3 === 0 ? 22 : 14, width: `${w}%`, borderRadius: 6, marginBottom: 14 }} />
          ))}
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem' }}>
            🧠 AI is crafting your personalised 4-week JEE roadmap…
          </div>
        </div>
      )}

      {/* Generated plan */}
      {studyPlan && !loading && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Brain size={18} style={{ color: 'var(--accent)' }} />
              <span style={{ fontWeight: 700, fontSize: '1rem' }}>Your AI Study Roadmap — {examTarget}</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={generatePlan}><RefreshCw size={13} /> Regenerate</button>
              <button className="btn btn-primary btn-sm" onClick={download}><Download size={13} /> PDF</button>
            </div>
          </div>
          <div className="pdf-watermark">JEE GENIUS AI</div>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <ReactMarkdown components={{
              h2: ({ children }) => <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.15rem', margin: '1.5rem 0 0.6rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.4rem' }}>{children}</h2>,
              h3: ({ children }) => <h3 style={{ color: '#10b981', fontSize: '0.92rem', margin: '1rem 0 0.4rem', fontWeight: 700 }}>{children}</h3>,
              strong: ({ children }) => <strong style={{ color: 'var(--text-primary)' }}>{children}</strong>,
              table: ({ children }) => <table style={{ width: '100%', borderCollapse: 'collapse', margin: '0.75rem 0', fontSize: '0.82rem' }}>{children}</table>,
              th: ({ children }) => <th style={{ background: 'var(--bg-secondary)', padding: '0.45rem 0.6rem', textAlign: 'left', color: 'var(--accent)', fontWeight: 700, border: '1px solid var(--border)' }}>{children}</th>,
              td: ({ children }) => <td style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{children}</td>,
              ul: ({ children }) => <ul style={{ paddingLeft: '1.3rem', margin: '0.4rem 0' }}>{children}</ul>,
              li: ({ children }) => <li style={{ marginBottom: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.7 }}>{children}</li>,
              p: ({ children }) => <p style={{ margin: '0.4rem 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.8 }}>{children}</p>,
            }}>{studyPlan}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Past plans */}
      {savedPlans.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>📂 Recent Plans</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {savedPlans.map(p => (
              <div key={p.id} className="card" style={{ padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.examTarget}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.date} · {p.prepLevel}</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setStudyPlan(p.full)}>Load</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
