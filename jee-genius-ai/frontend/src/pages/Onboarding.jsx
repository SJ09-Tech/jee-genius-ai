import { useState } from 'react'
import { useApp } from '../App'
import { getUpcomingExamInfo } from '../utils/chapters'
import { GraduationCap, Timer, ArrowRight, ArrowLeft, BrainCircuit, Target, BookOpen, BarChart } from 'lucide-react'
import './Onboarding.css'

const STEPS = [
  {
    id: 1,
    heroTitle: 'Quick Skill\nCheck',
    heroDesc: "Let's personalize your JEE Genius experience. Tell us your goals, and we'll craft the perfect trajectory for your JEE preparation.",
    badge: 'ADAPTIVE LEARNING ENGINE ACTIVE',
  },
  {
    id: 2,
    heroTitle: 'Subject\nStrengths',
    heroDesc: "Help us understand where you stand so we can focus the right topics and build the fastest path to your target rank.",
    badge: 'AI ANALYSIS MODE',
  },
  {
    id: 3,
    heroTitle: 'Your\nRank Goal',
    heroDesc: "Set your target and we'll build a focused roadmap to get you there. Every session will be calibrated to close the gap.",
    badge: 'PERSONALIZED ROADMAP READY',
  },
]

const EXAMS = [
  { id: 'jee_main', label: 'JEE Main', icon: '🎯', sub: 'NTA — NITs, IIITs' },
  { id: 'jee_adv', label: 'JEE Advanced', icon: '⚛️', sub: 'IIT Entrance' },
]


const STUDY_GOALS = [
  { id: '15m', label: '15m', sub: 'LIGHT' },
  { id: '30m', label: '30m', sub: 'FOCUSED' },
  { id: '1h', label: '1h+', sub: 'INTENSE' },
]

export default function Onboarding({ onComplete }) {
  const { user } = useApp()
  const [step, setStep] = useState(1)

  // Step 1
  const [exams, setExams] = useState(['jee_main'])
  const [goal, setGoal] = useState('30m')

  // Step 2
  const [strengths, setStrengths] = useState({ physics: 'medium', chemistry: 'medium', math: 'medium' })
  const handleStrengthChange = (subject, val) => setStrengths(p => ({ ...p, [subject]: val }))

  // Step 3
  const upcomingInfo = getUpcomingExamInfo(exams[0] || 'jee_main')
  const availableYears = upcomingInfo.yearOptions
  const [targetRank, setTargetRank] = useState('< 1000')
  const [examYear, setExamYear] = useState(() => availableYears[0])

  const toggleExam = (id) => {
    setExams(prev =>
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    )
  }

  const pct = Math.round((step / 3) * 100)
  const current = STEPS[step - 1]

  const handleNext = () => {
    if (step < 3) setStep(s => s + 1)
    else {
      // Save preferences to localStorage
      const prefs = { exams, goal, strengths, targetRank, examYear }
      localStorage.setItem('jg_onboarding', JSON.stringify(prefs))
      onComplete && onComplete(prefs)
    }
  }

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1)
  }

  return (
    <div className="ob-root">
      {/* Top bar */}
      <header className="ob-topbar">
        <div className="ob-logo">
          <img 
            src="/logo.png" 
            alt="JEE Genius AI" 
            style={{ 
              width: 34, height: 34, borderRadius: 8, 
              objectFit: 'cover', 
              boxShadow: '0 0 12px rgba(6,182,212,0.4)',
              border: '1px solid rgba(6,182,212,0.3)' 
            }} 
          />
          <span className="ob-logo-text">JEE Genius AI</span>
        </div>
        <span className="ob-step-label">Step {step} of 3</span>
      </header>

      {/* Body */}
      <main className="ob-body">
        {/* LEFT — Hero Panel */}
        <div className="ob-hero-panel">
          <div className="ob-hex-bg">
            <div className="ob-hex-glow" />
            <svg className="ob-hex-svg" viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Hexagonal mesh decoration */}
              {[...Array(7)].map((_, i) =>
                [...Array(5)].map((__, j) => {
                  const cx = 40 + i * 38
                  const cy = 40 + j * 50 + (i % 2) * 25
                  return (
                    <polygon
                      key={`hex-${i}-${j}`}
                      points={`${cx},${cy - 18} ${cx + 16},${cy - 9} ${cx + 16},${cy + 9} ${cx},${cy + 18} ${cx - 16},${cy + 9} ${cx - 16},${cy - 9}`}
                      fill={Math.random() > 0.8 ? "rgba(93, 227, 242, 0.05)" : "none"}
                      stroke="rgba(93, 227, 242, 0.15)"
                      strokeWidth="1"
                    />
                  )
                })
              )}
              {/* Central lit hexagons */}
              {[
                [150, 130, 0.4],
                [120, 108, 0.25],
                [180, 108, 0.2],
                [150, 86, 0.15],
              ].map(([cx, cy, op], i) => (
                <polygon
                  key={`lit-${i}`}
                  points={`${cx},${cy - 22} ${cx + 19},${cy - 11} ${cx + 19},${cy + 11} ${cx},${cy + 22} ${cx - 19},${cy + 11} ${cx - 19},${cy - 11}`}
                  fill={`rgba(93, 227, 242, ${op})`}
                  stroke="rgba(93, 227, 242, 0.5)"
                  strokeWidth="1"
                />
              ))}
            </svg>
          </div>
          <div className="ob-hero-text">
            <h1 className="ob-hero-title">
              {current.heroTitle.split('\n').map((line, i) => (
                <span key={i}>{line}<br /></span>
              ))}
            </h1>
            <p className="ob-hero-desc">{current.heroDesc}</p>
            <div className="ob-hero-badge">
              <div className="ob-badge-icon-wrapper">
                <BrainCircuit size={14} color="#111" />
              </div>
              <span>{current.badge}</span>
            </div>
          </div>
        </div>

        {/* RIGHT — Form Panel */}
        <div className="ob-form-panel">
          {/* Progress */}
          <div className="ob-progress-container">
            <div className="ob-progress-row">
              <span className="ob-progress-label">Setup</span>
              <span className="ob-progress-pct">{pct}%</span>
            </div>
            <div className="ob-progress-track">
              <div className="ob-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>

          {/* ── STEP 1 ── */}
          {step === 1 && (
            <div className="ob-step-content fade-in">
              <section className="ob-section">
                <h2 className="ob-section-title">
                  <GraduationCap className="ob-section-icon" size={24} /> Which exams are you targeting?
                </h2>
                <p className="ob-section-sub">Select all that apply.</p>
                <div className="ob-chips">
                  {EXAMS.map(e => (
                    <button
                      key={e.id}
                      className={`ob-chip ${exams.includes(e.id) ? 'ob-chip--active' : ''}`}
                      onClick={() => toggleExam(e.id)}
                    >
                      <span className="ob-chip-icon">{e.icon}</span>
                      <span>{e.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="ob-section">
                <h2 className="ob-section-title">
                  <Timer className="ob-section-icon" size={24} /> Set your daily study goal
                </h2>
                <p className="ob-section-sub">Consistency is key. You can change this later.</p>
                <div className="ob-chips ob-chips--3">
                  {STUDY_GOALS.map(g => (
                    <button
                      key={g.id}
                      className={`ob-chip ob-chip--goal ${goal === g.id ? 'ob-chip--active' : ''}`}
                      onClick={() => setGoal(g.id)}
                    >
                      <span className="ob-chip-time">{g.label}</span>
                      <span className="ob-chip-sub">{g.sub}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ── STEP 2 ── */}
          {step === 2 && (
            <div className="ob-step-content fade-in">
              <section className="ob-section">
                <h2 className="ob-section-title">
                  <BookOpen className="ob-section-icon" size={24} /> Rate your current strengths
                </h2>
                <p className="ob-section-sub">Be honest! We use this to adapt your learning curve.</p>
                
                {['physics', 'chemistry', 'math'].map(subj => (
                  <div key={subj} className="ob-strength-row" style={{ marginBottom: '1.25rem' }}>
                    <div style={{ textTransform: 'capitalize', fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>
                      {subj}
                    </div>
                    <div className="ob-chips ob-chips--3">
                      {['weak', 'medium', 'strong'].map(level => (
                        <button
                          key={level}
                          className={`ob-chip ob-chip--goal ${strengths[subj] === level ? 'ob-chip--active' : ''}`}
                          onClick={() => handleStrengthChange(subj, level)}
                          style={{ padding: '0.75rem', fontSize: '0.85rem', textTransform: 'capitalize' }}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* ── STEP 3 ── */}
          {step === 3 && (
            <div className="ob-step-content fade-in">
              <section className="ob-section">
                <h2 className="ob-section-title">
                  <Target className="ob-section-icon" size={24} /> Target Exam Year
                </h2>
                <div className="ob-chips ob-chips--3">
                  {availableYears.map(year => (
                    <button
                      key={year}
                      className={`ob-chip ob-chip--goal ${examYear === year ? 'ob-chip--active' : ''}`}
                      onClick={() => setExamYear(year)}
                      style={{ padding: '1rem', fontSize: '1rem', fontWeight: 600 }}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </section>

              <section className="ob-section">
                <h2 className="ob-section-title">
                  <BarChart className="ob-section-icon" size={24} /> Target Rank (AIR)
                </h2>
                <div className="ob-chips ob-chips--3">
                  {['< 500', '< 1000', '< 5000', '< 10000', 'Clear Cutoff'].map(rank => (
                    <button
                      key={rank}
                      className={`ob-chip ob-chip--goal ${targetRank === rank ? 'ob-chip--active' : ''}`}
                      onClick={() => setTargetRank(rank)}
                      style={{ padding: '1rem 0.5rem', fontSize: '0.9rem', fontWeight: 600 }}
                    >
                      {rank}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Nav */}
          <div className="ob-nav">
            {step > 1 ? (
              <button className="ob-back-btn" onClick={handleBack}>
                <ArrowLeft size={16} style={{ marginRight: '6px' }} /> Back
              </button>
            ) : (
              <button className="ob-back-btn" onClick={() => {}} style={{ visibility: 'hidden' }}>
                <ArrowLeft size={16} style={{ marginRight: '6px' }} /> Back
              </button>
            )}
            <button className="ob-cta-btn" onClick={handleNext}>
              Start My Journey <ArrowRight size={18} style={{ marginLeft: '6px' }} />
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
