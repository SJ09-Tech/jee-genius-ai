import { useState, useEffect } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { TrendingUp, BarChart3, Target, Zap, Brain } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const SUBJECT_COLORS = { Physics: '#3b82f6', Chemistry: '#10b981', Mathematics: '#f59e0b' }
const PIE_COLORS = ['#6366f1', '#10b981', '#ef4444', '#f59e0b']

export default function Analytics() {
  const { user, navigate } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [aiInsight, setAiInsight] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      const token = localStorage.getItem('sjtech_token')
      if (!token) { setLoading(false); return }
      try {
        const [perfRes, trendRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/analytics/performance`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/analytics/trend`, { headers: { 'Authorization': `Bearer ${token}` } }),
        ])
        const perf = perfRes.ok ? await perfRes.json() : {}
        const trend = trendRes.ok ? await trendRes.json() : { daily: [], subjectBreakdown: [], questionTypes: [] }
        setData({ ...perf, ...trend })
      } catch (e) {
        console.error(e)
        setData({ streak: 0, mockTestsCount: 0, pyqsSolved: 0, accuracy: 0, queriesUsed: 0, daily: [], subjectBreakdown: [], questionTypes: [] })
      } finally { setLoading(false) }
    }
    fetchAll()
  }, [])

  const generateInsight = async () => {
    const token = localStorage.getItem('sjtech_token')
    setAiLoading(true); setAiInsight('')
    try {
      const summary = `Student stats: ${data?.pyqsSolved || 0} PYQs solved, ${data?.mockTestsCount || 0} mock tests, ${data?.accuracy || 0}% overall accuracy, ${data?.streak || 0} day streak.`
      const prompt = `You are JEE Genius AI. Analyse these student statistics and provide 3 key insights:
${summary}
Subject breakdown: ${JSON.stringify(data?.subjectBreakdown || [])}

## 📊 Your Performance Analysis

### Key Observations (3 bullet points)
### What's Going Well
### What Needs Attention
### This Week's Priority

Keep it under 200 words. Be specific, practical and motivating.`

      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ prompt })
      })
      const d = await res.json()
      setAiInsight(d.text || '')
    } catch (e) { toast.error('Could not generate insight') } finally { setAiLoading(false) }
  }

  // Build trend data (last 14 days) — fallback to demo data if empty
  const trendData = (data?.daily || []).length > 0
    ? data.daily.slice(-14).map(d => ({ date: d.date?.slice(5) || d.date, score: d.avgScore || 0, questions: d.count || 0 }))
    : Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i))
        return { date: `${d.getMonth() + 1}/${d.getDate()}`, score: 0, questions: 0 }
      })

  const subjectData = (data?.subjectBreakdown || []).length > 0
    ? data.subjectBreakdown
    : [{ subject: 'Physics', accuracy: 0, solved: 0 }, { subject: 'Chemistry', accuracy: 0, solved: 0 }, { subject: 'Mathematics', accuracy: 0, solved: 0 }]

  const questionTypeData = (data?.questionTypes || []).length > 0
    ? data.questionTypes
    : [{ name: 'Single Correct', value: 60 }, { name: 'Multiple Correct', value: 20 }, { name: 'Integer', value: 15 }, { name: 'Skipped', value: 5 }]

  const radarData = subjectData.map(s => ({
    subject: s.subject?.slice(0, 5) || '—',
    accuracy: s.accuracy || 0,
    fullMark: 100,
  }))

  const TABS = ['overview', 'subjects', 'trends', 'ai insight']

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
      <div className="spinner" style={{ width: 48, height: 48, borderWidth: 4 }} />
      <div style={{ color: 'var(--text-muted)' }}>Loading your analytics…</div>
    </div>
  )

  return (
    <div className="page-body" style={{ maxWidth: 1100 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📈 Performance Analytics</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Deep insight into your JEE preparation — chapter accuracy, trends, and AI analysis.</p>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { label: 'Study Streak', value: `${data?.streak || 0} 🔥`, color: '#f59e0b', icon: '🎯' },
          { label: 'PYQs Solved', value: data?.pyqsSolved || 0, color: '#6366f1', icon: '📚' },
          { label: 'Mock Tests', value: data?.mockTestsCount || 0, color: '#8b5cf6', icon: '📝' },
          { label: 'Overall Accuracy', value: `${data?.accuracy || 0}%`, color: '#10b981', icon: '🎯' },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-icon" style={{ background: `${s.color}20`, border: `1px solid ${s.color}30`, fontSize: '1.4rem' }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'Space Grotesk', color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: '0.4rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600,
            background: activeTab === t ? 'rgba(99,102,241,0.15)' : 'transparent',
            color: activeTab === t ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: activeTab === t ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: 0, transition: 'all 0.18s'
          }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>📅 Daily Questions Solved (Last 7 Days)</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: '0.82rem' }} />
                <Bar dataKey="questions" name="Questions" fill="#6366f1" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>🎯 Answer Distribution</div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={questionTypeData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={4} dataKey="value">
                  {questionTypeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: '0.78rem' }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.5rem' }}>
              {questionTypeData.map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span style={{ color: 'var(--text-secondary)' }}>{t.name}</span>
                  </div>
                  <span style={{ fontWeight: 700, color: PIE_COLORS[i % PIE_COLORS.length] }}>{t.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subjects Tab */}
      {activeTab === 'subjects' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>📊 Subject-wise Accuracy</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {subjectData.map((s, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: SUBJECT_COLORS[s.subject] || '#6366f1' }}>{s.subject}</span>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontFamily: 'Space Grotesk', fontWeight: 800, color: s.accuracy >= 75 ? '#10b981' : s.accuracy >= 50 ? '#f59e0b' : '#ef4444' }}>{s.accuracy || 0}%</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{s.solved || 0} Qs</span>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${s.accuracy || 0}%`, background: SUBJECT_COLORS[s.subject] || '#6366f1' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>📡 Skill Radar</div>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                <Radar name="Accuracy" dataKey="accuracy" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: '0.78rem' }} formatter={v => [`${v}%`, 'Accuracy']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Trends Tab */}
      {activeTab === 'trends' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>📈 Score Trend (Last 14 Days)</div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, fontSize: '0.82rem' }} formatter={v => [`${v}%`, 'Avg Score']} />
              <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} name="Score %" />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            💡 <strong style={{ color: 'var(--text-primary)' }}>Tip:</strong> Solve at least 20 questions daily for consistent improvement. Track your score trend to spot plateaus early.
          </div>
        </div>
      )}

      {/* AI Insight Tab */}
      {activeTab === 'ai insight' && (
        <div>
          <button className="btn btn-primary" style={{ marginBottom: '1.25rem' }} onClick={generateInsight} disabled={aiLoading}>
            {aiLoading ? <><span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> Analysing…</> : <><Brain size={15} /> Generate AI Performance Insight</>}
          </button>
          {(aiLoading || aiInsight) && (
            <div className="card" style={{ padding: '2rem' }}>
              {aiLoading ? (
                [90, 70, 85].map((w, i) => <div key={i} className="skeleton" style={{ height: 15, width: `${w}%`, borderRadius: 6, marginBottom: 12 }} />)
              ) : (
                <ReactMarkdown components={{
                  h2: ({ children }) => <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.1rem', margin: '1.2rem 0 0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.4rem' }}>{children}</h2>,
                  h3: ({ children }) => <h3 style={{ color: '#10b981', fontSize: '0.92rem', margin: '0.9rem 0 0.35rem', fontWeight: 700 }}>{children}</h3>,
                  strong: ({ children }) => <strong style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                  ul: ({ children }) => <ul style={{ paddingLeft: '1.3rem', margin: '0.4rem 0' }}>{children}</ul>,
                  li: ({ children }) => <li style={{ marginBottom: '0.3rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{children}</li>,
                  p: ({ children }) => <p style={{ margin: '0.4rem 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.8 }}>{children}</p>,
                }}>{aiInsight}</ReactMarkdown>
              )}
            </div>
          )}
          {!aiLoading && !aiInsight && (
            <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧠</div>
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Click the button to get your AI performance analysis</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Our AI will analyse your streaks, accuracy, mock tests and give you 3 personalised insights.</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
