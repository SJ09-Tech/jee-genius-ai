import { useState, useEffect } from 'react'
import PremiumGate from '../components/PremiumGate'
import { useApp } from '../App'
import { canQuery } from '../utils/aiCore'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { Brain, TrendingUp, AlertTriangle, CheckCircle, Zap, RefreshCw, Target } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { EXAM_SYLLABUS } from '../utils/chapters'

function getStrengthLabel(acc) {
  if (acc === null) return { label: 'Not Attempted', color: '#475569', bg: 'rgba(71,85,105,0.12)', emoji: '⬜' }
  if (acc >= 75) return { label: 'Strong', color: '#10b981', bg: 'rgba(16,185,129,0.15)', emoji: '🟢' }
  if (acc >= 50) return { label: 'Average', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', emoji: '🟡' }
  return { label: 'Weak', color: '#ef4444', bg: 'rgba(239,68,68,0.15)', emoji: '🔴' }
}

function buildChapterStats(mockScores = [], pyqAttempts = [], syllabus = {}) {
  const stats = {}
  Object.keys(syllabus).forEach(subject => {
    stats[subject] = {}
    const chList = syllabus[subject] || []
    chList.forEach(ch => { stats[subject][ch] = { correct: 0, total: 0 } })
  })

  // From mock test scores
  mockScores.forEach(s => {
    const subj = s.subject
    const ch = s.chapter
    if (stats[subj]?.[ch] !== undefined) {
      stats[subj][ch].total += s.total || 0
      stats[subj][ch].correct += s.score || 0
    }
  })

  // From PYQ attempts (chapter-level)
  pyqAttempts.forEach(a => {
    const subj = a.subject
    const ch = a.chapter || 'General'
    if (stats[subj]?.[ch] !== undefined) {
      stats[subj][ch].total += 1
      if (a.isCorrect) stats[subj][ch].correct += 1
    }
  })

  return stats
}

export default function WeakTopics() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const syllabus = EXAM_SYLLABUS[selectedExam] || EXAM_SYLLABUS.jee_main
  const subjectsList = Object.keys(syllabus)

  const [activeSubject, setActiveSubject] = useState(subjectsList[0] || 'Physics')
  const [chapterStats, setChapterStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [aiPlan, setAiPlan] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [filter, setFilter] = useState('all') // all | weak | average | strong

  useEffect(() => {
    const newSubs = Object.keys(EXAM_SYLLABUS[selectedExam] || EXAM_SYLLABUS.jee_main)
    setActiveSubject(newSubs[0] || 'Physics')
  }, [selectedExam])

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true)
      const token = localStorage.getItem('sjtech_token')
      if (!token) { setLoading(false); return }
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/analytics/chapter-breakdown`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setChapterStats(buildChapterStats(data.mockScores || [], data.pyqAttempts || [], syllabus))
        } else {
          setChapterStats(buildChapterStats([], [], syllabus))
        }
      } catch {
        setChapterStats(buildChapterStats([], [], syllabus))
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [selectedExam])

  const getAccuracy = (subject, chapter) => {
    const s = chapterStats[subject]?.[chapter]
    if (!s || s.total === 0) return null
    return Math.round((s.correct / s.total) * 100)
  }

  const generateAIPlan = async () => {
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro for unlimited AI Study Plans.'); navigate('settings'); return }
    setAiLoading(true)
    try {
      const token = localStorage.getItem('sjtech_token')
      const weakChapters = []
      Object.keys(syllabus).forEach(subj => {
        (syllabus[subj] || []).forEach(ch => {
          const acc = getAccuracy(subj, ch)
          if (acc !== null && acc < 50) weakChapters.push({ subj, ch, acc })
        })
      })

      const weakList = weakChapters.slice(0, 8).map(x => `${x.subj} — ${x.ch} (${x.acc}%)`).join(', ')
      const prompt = `You are an AI Mentor for ${examConfig?.name}. A student preparing for ${examConfig?.name} has these weak topics: ${weakList || 'General syllabus review'}.

Generate a focused 2-week recovery plan tailored strictly for ${examConfig?.name}:

## 🎯 ${examConfig?.name} Weak Topic Recovery Plan

### Priority Ranking (Most Critical First)
Rank each weak chapter by importance for ${examConfig?.name}

### Week 1 — Foundation & Concept Repair
Day-by-day schedule: which chapter to study, how many hours, specific problem types to practice

### Week 2 — High-Speed Practice & Mock Drills
Mock test schedule, revision strategy, high-yield formula consolidation

### Quick Wins (Start Today)
3 specific high-scoring actions the student can execute immediately

### Master ${examConfig?.shortName} Strategy
Key exam strategy for maximizing percentile from weak topics.`
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ prompt })
      })
      const data = await res.json()
      setAiPlan(data.text || '')
      toast.success('AI Study Plan generated!')
    } catch (e) { toast.error(e.message) } finally { setAiLoading(false) }
  }

  const SUBJECTS = subjectsList
  const SUBJ_COLORS = {
    Physics: '#3b82f6',
    Chemistry: '#10b981',
    Mathematics: '#f59e0b',
    Biology: '#10b981',
    'General Ability (GAT)': '#f59e0b'
  }

  const chapters = syllabus[activeSubject] || []
  const filtered = chapters.filter(ch => {
    const acc = getAccuracy(activeSubject, ch)
    if (filter === 'all') return true
    const { label } = getStrengthLabel(acc)
    return label.toLowerCase() === filter || (filter === 'not' && acc === null)
  })

  const subjectSummary = SUBJECTS.map(s => {
    const chs = syllabus[s] || []
    const attempted = chs.filter(ch => getAccuracy(s, ch) !== null)
    const weak = attempted.filter(ch => (getAccuracy(s, ch) ?? 100) < 50)
    const strong = attempted.filter(ch => (getAccuracy(s, ch) ?? 0) >= 75)
    const avgAcc = attempted.length ? Math.round(attempted.reduce((sum, ch) => sum + (getAccuracy(s, ch) ?? 0), 0) / attempted.length) : 0
    return { s, attempted: attempted.length, weak: weak.length, strong: strong.length, avgAcc, total: chs.length }
  })

  const weakChapters = Object.keys(syllabus).flatMap(subj =>
    (syllabus[subj] || [])
      .map(ch => ({ subj, ch, acc: getAccuracy(subj, ch) }))
      .filter(x => x.acc !== null && x.acc < 50)
  )

  const radarData = (syllabus[activeSubject] || []).slice(0, 8).map(ch => ({
    chapter: ch.length > 12 ? ch.slice(0, 12) + '…' : ch,
    accuracy: getAccuracy(activeSubject, ch) ?? 0,
  }))

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
      <div className="spinner" style={{ width: 48, height: 48, borderWidth: 4 }} />
      <div style={{ color: 'var(--text-muted)' }}>Analyzing your performance data…</div>
    </div>
  )

  return (
    <PremiumGate featureName="Weak Topics Analysis" description="AI pinpoints your exact weaknesses and generates a custom roadmap to fix them.">
      <div className="page-body" style={{ maxWidth: 1100 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>🎯 Weak Topic Tracker</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
          AI analysis of your practice data — see exactly where you're losing marks.
        </p>
      </div>

      {/* Subject overview cards */}
      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        {subjectSummary.map(({ s, attempted, weak, strong, avgAcc, total }) => (
          <div key={s} className="card" style={{ padding: '1.25rem', borderLeft: `3px solid ${SUBJ_COLORS[s]}`, cursor: 'pointer', transition: 'all 0.2s' }}
            onClick={() => setActiveSubject(s)}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: SUBJ_COLORS[s] }}>{s}</span>
              <span style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 900, color: avgAcc >= 75 ? '#10b981' : avgAcc >= 50 ? '#f59e0b' : '#ef4444' }}>
                {attempted > 0 ? `${avgAcc}%` : '—'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span>📊 {attempted}/{total} chapters done</span>
              <span style={{ color: '#ef4444' }}>🔴 {weak} weak</span>
              <span style={{ color: '#10b981' }}>🟢 {strong} strong</span>
            </div>
            <div className="progress-bar" style={{ marginTop: '0.75rem' }}>
              <div className="progress-fill" style={{ width: `${(attempted / total) * 100}%`, background: SUBJ_COLORS[s] }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Chapter Heat Map */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>📋 Chapter Accuracy — {activeSubject}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Click a subject card above to switch</div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {['all', 'weak', 'average', 'strong'].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: '0.25rem 0.65rem', borderRadius: 8, fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                  border: `1px solid ${filter === f ? SUBJ_COLORS[activeSubject] : 'var(--border)'}`,
                  background: filter === f ? `${SUBJ_COLORS[activeSubject]}20` : 'transparent',
                  color: filter === f ? SUBJ_COLORS[activeSubject] : 'var(--text-muted)',
                }}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filtered.map(ch => {
              const acc = getAccuracy(activeSubject, ch)
              const { label, color, bg, emoji } = getStrengthLabel(acc)
              return (
                <div key={ch} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 0.85rem', borderRadius: 10, background: bg, border: `1px solid ${color}25`, transition: 'all 0.18s' }}>
                  <span style={{ fontSize: '1rem' }}>{emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{ch}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                      {acc !== null ? `${chapterStats[activeSubject]?.[ch]?.correct || 0}/${chapterStats[activeSubject]?.[ch]?.total || 0} correct` : 'Not practised yet'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.1rem', color }}>{acc !== null ? `${acc}%` : '—'}</div>
                    <div style={{ fontSize: '0.68rem', color, fontWeight: 600 }}>{label}</div>
                  </div>
                  {acc !== null && (
                    <div style={{ width: 50 }}>
                      <div style={{ height: 6, borderRadius: 4, background: 'var(--border)' }}>
                        <div style={{ height: '100%', borderRadius: 4, background: color, width: `${acc}%`, transition: 'width 0.5s' }} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No chapters match this filter.</div>
            )}
          </div>
        </div>

        {/* Right panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Radar chart */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.75rem' }}>📡 Skill Radar — {activeSubject}</div>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="chapter" tick={{ fill: '#64748b', fontSize: 10 }} />
                <Radar name="Accuracy" dataKey="accuracy" stroke={SUBJ_COLORS[activeSubject]} fill={SUBJ_COLORS[activeSubject]} fillOpacity={0.25} />
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.78rem' }} formatter={(v) => [`${v}%`, 'Accuracy']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Weak topic alert */}
          {weakChapters.length > 0 && (
            <div className="card" style={{ padding: '1.25rem', borderLeft: '3px solid #ef4444', background: 'rgba(239,68,68,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <AlertTriangle size={16} style={{ color: '#ef4444' }} />
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#ef4444' }}>🚨 Weak Areas ({weakChapters.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {weakChapters.slice(0, 5).map((w, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{w.subj} › {w.ch}</span>
                    <span style={{ color: '#ef4444', fontWeight: 700, fontFamily: 'Space Grotesk' }}>{w.acc}%</span>
                  </div>
                ))}
                {weakChapters.length > 5 && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>+{weakChapters.length - 5} more…</div>}
              </div>
            </div>
          )}

          {/* AI Plan button */}
          <button className="btn btn-primary" style={{ justifyContent: 'center', padding: '0.85rem' }} onClick={generateAIPlan} disabled={aiLoading}>
            {aiLoading ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Generating Plan…</> : <><Brain size={16} /> Generate AI Recovery Plan</>}
          </button>

          {/* Legend */}
          <div className="card" style={{ padding: '1rem' }}>
            <div style={{ fontWeight: 600, fontSize: '0.8rem', marginBottom: '0.6rem', color: 'var(--text-muted)' }}>LEGEND</div>
            {[{ e: '🟢', l: 'Strong (≥75%)', c: '#10b981' }, { e: '🟡', l: 'Average (50–74%)', c: '#f59e0b' }, { e: '🔴', l: 'Weak (<50%)', c: '#ef4444' }, { e: '⬜', l: 'Not attempted', c: '#475569' }].map((x, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', fontSize: '0.78rem', color: x.c }}>
                <span>{x.e}</span><span>{x.l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Study Plan */}
      {(aiLoading || aiPlan) && (
        <div className="card" style={{ padding: '2rem' }}>
          {aiLoading ? (
            <div style={{ textAlign: 'center', padding: '1.5rem' }}>
              {[90, 70, 85, 60, 75].map((w, i) => <div key={i} className="skeleton" style={{ height: 16, width: `${w}%`, borderRadius: 6, marginBottom: 10 }} />)}
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.75rem' }}>🧠 Crafting your personalized recovery plan…</div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <Brain size={18} style={{ color: 'var(--accent)' }} />
                <span style={{ fontWeight: 700, fontSize: '1rem' }}>AI Recovery Plan</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setAiPlan('')} style={{ marginLeft: 'auto' }}><RefreshCw size={13} /> Regenerate</button>
              </div>
              <ReactMarkdown components={{
                h2: ({ children }) => <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.15rem', margin: '1.4rem 0 0.6rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.4rem' }}>{children}</h2>,
                h3: ({ children }) => <h3 style={{ color: '#10b981', fontSize: '0.95rem', margin: '1rem 0 0.4rem', fontWeight: 700 }}>{children}</h3>,
                strong: ({ children }) => <strong style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                ul: ({ children }) => <ul style={{ paddingLeft: '1.4rem', margin: '0.4rem 0' }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{children}</li>,
                p: ({ children }) => <p style={{ margin: '0.4rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.8 }}>{children}</p>,
              }}>{aiPlan}</ReactMarkdown>
            </>
          )}
        </div>
      )}
    </div>
      </PremiumGate>
  )
}
