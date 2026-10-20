import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { Brain, FlaskConical, BarChart3, ClipboardList, GitBranch, FileText, Newspaper, TrendingUp, Target, Zap, BookOpen, ChevronRight, BookX } from 'lucide-react'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'

const quickActions = [
  { id: 'tutor', icon: Brain, label: 'Ask AI Tutor', desc: 'Get instant doubt solutions', color: '#0d9488', bg: 'rgba(13,148,136,0.1)' },
  { id: 'formulas', icon: FlaskConical, label: 'Formula Sheet', desc: 'Generate & download formulas', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
  { id: 'mistakes', icon: BookX, label: 'Mistake Copy', desc: 'Re-attempt & master errors', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  { id: 'mock', icon: ClipboardList, label: 'Mock Test', desc: 'Practice with AI evaluation', color: '#0f766e', bg: 'rgba(15,118,110,0.1)' },
  { id: 'mindmap', icon: GitBranch, label: 'Mind Map', desc: 'Visual learning for any topic', color: '#0d9488', bg: 'rgba(13,148,136,0.1)' },
  { id: 'notes', icon: FileText, label: 'Short Notes', desc: 'Quick revision in 10 mins', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
]

const recentActivity = []
const topChapters = []

export default function Dashboard() {
  const { navigate, user, selectedExam, examConfig } = useApp()
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const [stats, setStats] = useState(() => {
    try {
      const saved = localStorage.getItem('jg_user_stats')
      if (saved) return JSON.parse(saved)
    } catch (e) { /* ignore */ }
    return { streak: 1, mockTestsCount: 0, pyqsSolved: 0, accuracy: 0, queriesUsed: 0, subjectBreakdown: {} }
  })
  const [dailyChallenge, setDailyChallenge] = useState(null)
  const [challengeState, setChallengeState] = useState(null)

  // Dynamic subjects based on active exam
  const examSubjectsList = getSubjectsForExam(selectedExam)
  const subjectColors = {
    Physics: 'var(--physics)',
    Chemistry: 'var(--chemistry)',
    Mathematics: 'var(--maths)',
    Biology: '#10b981',
    'General Ability (GAT)': '#f59e0b'
  }
  const subjectIcons = {
    Physics: '⚡',
    Chemistry: '⚗️',
    Mathematics: '📐',
    Biology: '🧬',
    'General Ability (GAT)': '🎖️'
  }

  const subjects = examSubjectsList.map(subName => {
    const chaptersList = getChaptersForSubject(selectedExam, subName)
    const subStats = stats?.subjectBreakdown?.[subName]
    return {
      name: subName,
      color: subjectColors[subName] || 'var(--accent)',
      icon: subjectIcons[subName] || '📖',
      progress: subStats?.avgAccuracy || 0,
      chapters: chaptersList.length,
      done: subStats?.tests || 0
    }
  })

  // Load onboarding preferences for personalization
  const prefs = (() => { try { return JSON.parse(localStorage.getItem('jg_onboarding') || '{}') } catch { return {} } })()
  const targetRank = prefs.targetRank || 'Top 1% Percentile'

  // Dynamic Exam Countdown calculation
  const targetExamDate = new Date(examConfig?.targetDate || `${new Date().getFullYear() + 1}-01-24`)
  const msPerDay = 86400000
  const daysToExam = Math.max(0, Math.ceil((targetExamDate - new Date()) / msPerDay))

  const fetchAnalytics = async () => {
    const token = getAuthToken()
    if (token) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/analytics/performance`, {
          headers: getAuthHeaders()
        })
        if (res.ok) {
          const data = await res.json()
          setStats(prev => {
            const merged = {
              ...data,
              streak: Math.max(data.streak || 1, prev.streak || 1),
              longestStreak: Math.max(data.longestStreak || 1, prev.longestStreak || 1, prev.streak || 1),
              mockTestsCount: Math.max(data.mockTestsCount || 0, prev.mockTestsCount || 0),
              pyqsSolved: Math.max(data.pyqsSolved || 0, prev.pyqsSolved || 0),
              accuracy: data.accuracy !== undefined ? data.accuracy : (prev.accuracy || 0),
              subjectBreakdown: data.subjectBreakdown || prev.subjectBreakdown || {}
            }
            try {
              localStorage.setItem('jg_user_stats', JSON.stringify(merged))
            } catch (e) { /* ignore */ }

            // Sync with backend if local had higher persistent progress
            if ((prev.streak || 0) > (data.streak || 0) || (prev.pyqsSolved || 0) > (data.pyqsSolved || 0)) {
              fetch(`${API_BASE_URL}/api/analytics/sync-stats`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  streak: merged.streak,
                  longestStreak: merged.longestStreak,
                  mockTestsCount: merged.mockTestsCount,
                  questionsSolved: merged.pyqsSolved,
                  accuracy: merged.accuracy
                })
              }).catch(() => {})
            }
            return merged
          })
        }

        const todayStr = new Date().toISOString().split('T')[0]
        const dcKey = `jg_dc_${selectedExam || 'jee_main'}_${todayStr}`

        const dcRes = await fetch(`${API_BASE_URL}/api/ai/daily-challenge?exam=${selectedExam || 'jee_main'}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (dcRes.ok) {
          const dcData = await dcRes.json()
          if (dcData.challenge) {
            setDailyChallenge(dcData.challenge)
            const answered = localStorage.getItem(dcKey)
            setChallengeState(answered || null)
          }
        }
      } catch (err) {
        console.warn('Dashboard fetch analytics note:', err)
      }
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [selectedExam])

  const handleChallengeAnswer = (opt) => {
    if (challengeState) return
    const isCorrect = dailyChallenge.correctOption !== undefined 
      ? (typeof opt === 'number' ? opt === dailyChallenge.correctOption : opt.startsWith(String.fromCharCode(65 + dailyChallenge.correctOption)))
      : (dailyChallenge.answer && (Array.isArray(dailyChallenge.answer) ? dailyChallenge.answer.includes(opt[0]) : opt[0] === dailyChallenge.answer))
    const state = isCorrect ? 'correct' : 'wrong'
    setChallengeState(state)
    const todayStr = new Date().toISOString().split('T')[0]
    localStorage.setItem(`jg_dc_${selectedExam || 'jee_main'}_${todayStr}`, state)
    if (isCorrect) {
      import('react-canvas-confetti').then(module => {
        const confetti = module.default
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
      })

      // Advance persistent streak and question count immediately
      setStats(prev => {
        const lastActive = localStorage.getItem('jg_last_active_date')
        const newStreak = lastActive === todayStr ? (prev.streak || 1) : (prev.streak || 0) + 1
        localStorage.setItem('jg_last_active_date', todayStr)
        const updated = {
          ...prev,
          streak: newStreak,
          longestStreak: Math.max(prev.longestStreak || 1, newStreak),
          pyqsSolved: (prev.pyqsSolved || 0) + 1
        }
        try {
          localStorage.setItem('jg_user_stats', JSON.stringify(updated))
        } catch (e) {}
        return updated
      })
    }

    // Log to backend analytics and refresh live counters
    const token = getAuthToken()
    if (token) {
      fetch(`${API_BASE_URL}/api/analytics/pyq-attempt`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          subject: dailyChallenge.subject || 'Physics',
          chapter: dailyChallenge.topic || 'Daily Challenge',
          questionId: dailyChallenge.id || `dc_${todayStr}`,
          isCorrect,
          timeSpentSeconds: 45
        })
      }).then(() => fetchAnalytics()).catch(err => console.error(err))
    }
  }

  const earnedBadges = [
    { icon: '🔥', title: 'Streak Master', desc: '7 Day Streak', earned: stats.streak >= 7 },
    { icon: '📝', title: 'Mock Warrior', desc: '10 Mock Tests', earned: stats.mockTestsCount >= 10 },
    { icon: '🎯', title: 'Sharpshooter', desc: '90%+ Accuracy', earned: stats.accuracy >= 90 && stats.pyqsSolved > 20 },
    { icon: '📚', title: 'PYQ Pro', desc: '100 Questions Solved', earned: stats.pyqsSolved >= 100 },
  ]

  return (
    <div className="page-body" style={{ maxWidth: 1200 }}>

      {/* Welcome */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>{today}</div>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
          Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0] || 'Aspirant'} 👋</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Preparing for <strong style={{ color: examConfig?.color || 'var(--accent)' }}>{examConfig?.name}</strong>. Practice questions and take mock tests to accelerate your rank!
        </p>
      </div>

      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { label: 'Study Streak', value: `${stats.streak} days 🔥`, icon: '🎯', color: '#f59e0b' },
          { label: 'Questions Solved', value: stats.pyqsSolved || 0, icon: '📚', color: '#0d9488' },
          { label: 'Overall Accuracy', value: `${stats.averageAccuracy || stats.accuracy || 0}%`, icon: '📝', color: '#14b8a6' },
          { label: 'AI Queries Today', value: `${stats.queriesUsed || 0} / ${user?.plan === 'free' ? '10' : '∞'}`, icon: '🧠', color: '#06b6d4' },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-icon" style={{ background: `${s.color}20`, border: `1px solid ${s.color}30`, fontSize: '1.4rem' }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'Space Grotesk' }}>{s.value}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-main-grid">
        <div>
          {/* Quick Actions */}
          <h3 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>Quick Actions</h3>
          <div className="dashboard-actions-grid">
            {quickActions.map((a, i) => {
              const Icon = a.icon
              return (
                <button
                  key={i}
                  onClick={() => navigate(a.id)}
                  style={{
                    background: a.bg,
                    border: `1px solid ${a.color}30`,
                    borderRadius: 'var(--radius)',
                    padding: '1.25rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = `${a.color}30`; e.currentTarget.style.transform = 'none' }}
                >
                  <Icon size={22} style={{ color: a.color }} />
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{a.label}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.desc}</div>
                </button>
              )
            })}
          </div>

          {/* Subject Progress */}
          <h3 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>{examConfig?.name} Syllabus Progress</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            {subjects.map((s, i) => (
              <div key={i} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>{s.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700 }}>{s.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.chapters} syllabus chapters</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.3rem', color: s.color }}>{s.progress}%</div>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${s.progress}%`, background: s.color }} />
                </div>
              </div>
            ))}
          </div>

          {/* Daily Challenge Widget */}
          <h3 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Zap size={18} style={{ color: '#f59e0b' }} /> Daily Challenge ({examConfig?.shortName})
          </h3>
          <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem', borderLeft: '4px solid #f59e0b' }}>
            {dailyChallenge ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>{dailyChallenge.subject}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>Expires at midnight</span>
                  </div>
                  {challengeState === 'correct' && <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.85rem' }}>✓ Correct! (+1 Streak)</span>}
                  {challengeState === 'wrong' && <span style={{ color: 'var(--danger)', fontWeight: 700, fontSize: '0.85rem' }}>✗ Incorrect</span>}
                </div>
                <div style={{ fontSize: '0.95rem', marginBottom: '1.25rem', lineHeight: 1.6 }}>{dailyChallenge.question}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {dailyChallenge.options?.map((opt, i) => {
                    const isAns = dailyChallenge.answer && (Array.isArray(dailyChallenge.answer) ? dailyChallenge.answer.includes(opt[0]) : opt[0] === dailyChallenge.answer)
                    let bg = 'var(--bg-secondary)', border = 'var(--border)'
                    if (challengeState) {
                      if (isAns) { bg = 'rgba(16,185,129,0.15)'; border = 'var(--success)' }
                    }
                    return (
                      <button key={i} onClick={() => handleChallengeAnswer(opt)} disabled={!!challengeState} style={{
                        padding: '0.75rem 1rem', background: bg, border: `1px solid ${border}`, borderRadius: 8,
                        textAlign: 'left', fontSize: '0.85rem', cursor: challengeState ? 'default' : 'pointer', transition: 'all 0.2s',
                        color: 'var(--text-primary)'
                      }}>
                        {opt}
                      </button>
                    )
                  })}
                </div>
                {challengeState && (dailyChallenge.explanation || dailyChallenge.solution) && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(13,148,136,0.05)', border: '1px solid rgba(13,148,136,0.2)', borderRadius: 8, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--accent)', display: 'block', marginBottom: '0.25rem' }}>Explanation:</strong>
                    {dailyChallenge.explanation || dailyChallenge.solution}
                  </div>
                )}
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
                <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Loading today's challenge...
              </div>
            )}
          </div>

        </div>

        {/* Right sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Exam Countdown */}
          <div className="card" style={{
            background: `linear-gradient(135deg, ${examConfig?.color || 'var(--accent)'}20, rgba(6,182,212,0.15))`,
            border: `1px solid ${examConfig?.color || 'var(--accent)'}40`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Target size={16} style={{ color: examConfig?.color || 'var(--accent)' }} />
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{examConfig?.name} Countdown</span>
            </div>
            <div style={{ fontFamily: 'Space Grotesk', fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.25rem' }}>
              <span className="gradient-text">{daysToExam}</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>days to {examConfig?.nextSessionName || examConfig?.targetName || `${examConfig?.name} ${examConfig?.targetYear || ''}`}</div>
            <div className="divider" />
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              🎯 Target: <strong style={{ color: examConfig?.color || 'var(--accent)' }}>{targetRank}</strong>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
              Keep your streak going!
            </div>
          </div>

          {/* High Weightage Chapters */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>🔥 High Weightage</div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('pyq')}>
                View all <ChevronRight size={12} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {topChapters.length > 0 ? topChapters.map((c, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="number-pill">{i + 1}</span>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{c.chapter}</div>
                      <span className={`badge ${c.badge}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.5rem' }}>{c.subject}</span>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '0.85rem', color: 'var(--warning)', flexShrink: 0 }}>
                    {c.weightage}
                  </div>
                </div>
              )) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0', textAlign: 'center' }}>
                  Select chapters to start high-yield revision.
                </div>
              )}
            </div>
          </div>


          {/* Recent Activity */}
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>Recent Activity</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recentActivity.length > 0 ? recentActivity.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: '1.2rem', flexShrink: 0 }}>{a.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 500 }}>{a.text}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{a.time}{a.score && <span style={{ color: 'var(--success)', marginLeft: '0.5rem' }}>Score: {a.score}</span>}</div>
                  </div>
                </div>
              )) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0', textAlign: 'center' }}>
                  No recent activity found.
                </div>
              )}
            </div>
          </div>

          {/* Achievement Badges */}
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>🏆 Achievements</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>{earnedBadges.filter(b => b.earned).length} Unlocked</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {earnedBadges.map((b, i) => (
                <div key={i} style={{ 
                  padding: '0.75rem', borderRadius: 8, 
                  background: b.earned ? 'rgba(13,148,136,0.08)' : 'var(--bg-secondary)', 
                  border: `1px solid ${b.earned ? 'rgba(13,148,136,0.3)' : 'var(--border)'}`,
                  opacity: b.earned ? 1 : 0.6,
                  display: 'flex', alignItems: 'center', gap: '0.5rem'
                }}>
                  <div style={{ fontSize: '1.4rem' }}>{b.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: b.earned ? 'var(--text-primary)' : 'var(--text-muted)' }}>{b.title}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{b.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
