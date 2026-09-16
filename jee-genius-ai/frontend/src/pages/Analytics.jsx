import { useState, useEffect } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { TrendingUp, BarChart3, Target, Zap, Brain } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar
} from 'recharts'

const SUBJECT_COLORS = { Physics: '#0d9488', Chemistry: '#06b6d4', Mathematics: '#14b8a6' }

export default function Analytics() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      const token = localStorage.getItem('sjtech_token')
      if (!token) { setLoading(false); return }
      try {
        const [perfRes, trendRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/analytics/performance`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/analytics/trend`, { headers: { 'Authorization': `Bearer ${token}` } }),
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



  // Build trend data strictly from DB
  const trendData = (data?.daily || []).length > 0
    ? data.daily.slice(-14).map(d => ({ date: d.date?.slice(5) || d.date, score: d.avgScore || 0, questions: d.count || 0 }))
    : []

  const topicData = (data?.topicBreakdown || []).length > 0
    ? data.topicBreakdown
    : []

  const weakTopics = topicData.filter(t => t.accuracy < 40)
  const moderateTopics = topicData.filter(t => t.accuracy >= 40 && t.accuracy <= 90)
  const strongTopics = topicData.filter(t => t.accuracy > 90)

  const TABS = ['overview', 'topics', 'trends']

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
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Deep insight into your {examConfig?.name || 'JEE'} preparation — chapter accuracy, trends, and AI analysis.</p>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { label: 'Study Streak', value: `${data?.streak || 0} 🔥`, color: '#f59e0b', icon: '🎯' },
          { label: 'PYQs Solved', value: data?.pyqsSolved || 0, color: '#0d9488', icon: '📚' },
          { label: 'Mock Tests', value: data?.mockTestsCount || 0, color: '#06b6d4', icon: '📝' },
          { label: 'Overall Accuracy', value: `${data?.accuracy || 0}%`, color: '#14b8a6', icon: '🎯' },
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
            background: activeTab === t ? 'rgba(13,148,136,0.15)' : 'transparent',
            color: activeTab === t ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: activeTab === t ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: 0, transition: 'all 0.18s'
          }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>📅 Daily Questions Solved (Last 7 Days)</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.82rem' }} />
                <Bar dataKey="questions" name="Questions" fill="#0d9488" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Topics Tab */}
      {activeTab === 'topics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid #ef4444' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '1rem', color: '#ef4444' }}>⚠️ Weak Topics ({'<'} 40% Accuracy)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {weakTopics.length > 0 ? weakTopics.map((t, i) => (
                <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600 }}>
                  {t.chapter} ({t.accuracy}%)
                </span>
              )) : <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No weak topics yet. Keep it up!</span>}
            </div>
          </div>

          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '1rem', color: '#f59e0b' }}>⚖️ Moderate Topics (40% - 90%)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {moderateTopics.length > 0 ? moderateTopics.map((t, i) => (
                <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'rgba(245,158,11,0.1)', color: '#f59e0b', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600 }}>
                  {t.chapter} ({t.accuracy}%)
                </span>
              )) : <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Solve more questions to build your profile.</span>}
            </div>
          </div>

          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid #10b981' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '1rem', color: '#10b981' }}>💪 Strong Topics ({'>'} 90% Accuracy)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {strongTopics.length > 0 ? strongTopics.map((t, i) => (
                <span key={i} style={{ padding: '0.4rem 0.8rem', background: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600 }}>
                  {t.chapter} ({t.accuracy}%)
                </span>
              )) : <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>You don't have any strong topics yet.</span>}
            </div>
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
              <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.82rem' }} formatter={v => [`${v}%`, 'Avg Score']} />
              <Line type="monotone" dataKey="score" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 4, fill: '#0d9488' }} activeDot={{ r: 6 }} name="Score %" />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            💡 <strong style={{ color: 'var(--text-primary)' }}>Tip:</strong> Solve at least 20 questions daily for consistent improvement. Track your score trend to spot plateaus early.
          </div>
        </div>
      )}
    </div>
  )
}
