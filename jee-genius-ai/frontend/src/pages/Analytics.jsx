import { useState, useEffect } from 'react'
import PremiumGate from '../components/PremiumGate'
import { useApp } from '../App'
import { TrendingUp, BarChart3, Target, Zap, Brain, Award, Clock, ArrowRight, CheckCircle, FileText, AlertCircle } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar
} from 'recharts'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'

const SUBJECT_COLORS = { Physics: '#0d9488', Chemistry: '#06b6d4', Mathematics: '#14b8a6' }

export default function Analytics() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem('jg_user_stats')
      if (saved) return JSON.parse(saved)
    } catch (e) { /* ignore */ }
    return null
  })
  const [loading, setLoading] = useState(() => !localStorage.getItem('jg_user_stats'))
  const [activeTab, setActiveTab] = useState('overview')
  const [subjectFilter, setSubjectFilter] = useState('All')

  useEffect(() => {
    const fetchAll = async () => {
      const token = getAuthToken()
      if (!token) { setLoading(false); return }
      try {
        const [perfRes, trendRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/analytics/performance`, { headers: getAuthHeaders() }),
          fetch(`${API_BASE_URL}/api/analytics/trend`, { headers: getAuthHeaders() }),
        ])
        const perf = perfRes.ok ? await perfRes.json() : {}
        const trend = trendRes.ok ? await trendRes.json() : { daily: [], subjectBreakdown: [], questionTypes: [] }
        
        setData(prev => {
          const merged = {
            ...prev,
            ...trend,
            ...perf,
            streak: Math.max(perf.streak || 1, prev?.streak || 1),
            longestStreak: Math.max(perf.longestStreak || 1, prev?.longestStreak || 1, prev?.streak || 1),
            mockTestsCount: Math.max(perf.mockTestsCount || 0, prev?.mockTestsCount || 0),
            pyqsSolved: Math.max(perf.pyqsSolved || 0, prev?.pyqsSolved || 0),
            accuracy: perf.accuracy !== undefined ? perf.accuracy : (prev?.accuracy || 0)
          }
          try {
            localStorage.setItem('jg_user_stats', JSON.stringify(merged))
          } catch (e) { /* ignore */ }
          return merged
        })
      } catch (e) {
        console.warn('Analytics fetch note:', e)
        // Never reset student data to zeros on catch!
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

  // Merge server mock test scores with local cache for immediate reflection
  const serverRecent = data?.recentScores || []
  let localRecent = []
  try {
    localRecent = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
  } catch (e) { localRecent = [] }

  const combinedRecentMap = new Map()
  serverRecent.forEach(s => {
    const key = s.id || `${s.subject}_${s.date}_${s.score}`
    combinedRecentMap.set(key, s)
  })
  localRecent.forEach(l => {
    const key = l.id || `${l.subject}_${l.date}_${l.score}`
    if (!combinedRecentMap.has(key)) {
      combinedRecentMap.set(key, l)
    }
  })

  const allMockTests = Array.from(combinedRecentMap.values()).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))

  const filteredMockTests = subjectFilter === 'All' 
    ? allMockTests 
    : allMockTests.filter(t => (t.subject || '').toLowerCase().includes(subjectFilter.toLowerCase()))

  const totalMockTestsTaken = Math.max(data?.mockTestsCount || 0, allMockTests.length)
  const avgTestAccuracy = allMockTests.length > 0
    ? Math.round(allMockTests.reduce((acc, t) => acc + (t.accuracy || 0), 0) / allMockTests.length)
    : (data?.accuracy || 0)
  const bestTestScore = allMockTests.length > 0
    ? Math.max(...allMockTests.map(t => t.accuracy || 0))
    : 0

  // Calculate mock questions to ensure they are immediately counted in Total Questions
  const totalMockQuestions = allMockTests.reduce((acc, t) => acc + Math.max(1, Math.round((t.total || 20) / 4)), 0)
  const serverMockIds = new Set(serverRecent.map(s => s.id))
  const localOnlyMockTests = localRecent.filter(l => !serverMockIds.has(l.id))
  const localOnlyQuestions = localOnlyMockTests.reduce((acc, t) => acc + Math.max(1, Math.round((t.total || 20) / 4)), 0)
  const totalQuestionsSolved = Math.max((data?.pyqsSolved || 0) + localOnlyQuestions, totalMockQuestions)

  const subjectBreakdown = data?.subjectBreakdown || {
    Physics: { tests: 0, questions: 0, avgAccuracy: 0 },
    Chemistry: { tests: 0, questions: 0, avgAccuracy: 0 },
    Mathematics: { tests: 0, questions: 0, avgAccuracy: 0 },
  }

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'mocktests', label: `Mock Tests (${allMockTests.length})` },
    { id: 'topics', label: 'Topic Mastery' },
    { id: 'trends', label: '14-Day Trends' }
  ]

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
      <div className="spinner" style={{ width: 48, height: 48, borderWidth: 4 }} />
      <div style={{ color: 'var(--text-muted)' }}>Loading your performance analytics…</div>
    </div>
  )

  return (
    <PremiumGate
      featureName="Performance Analytics & Trends"
      description="Track your mock test accuracy trends, topic mastery breakdowns, and score trajectories to maximize your final percentile."
    >
      <div className="page-body" style={{ maxWidth: 1100 }}>
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 800 }}>📈 Performance Analytics</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            Real-time insight into your {examConfig?.name || 'JEE'} preparation — mock test results, subject mastery, and score trends.
          </p>
        </div>
        <button 
          className="btn btn-primary btn-sm"
          onClick={() => navigate('mock')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <FileText size={15} /> Take Mock Test
        </button>
      </div>

      {/* Top Stat Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { label: 'Study Streak', value: `${Math.max(1, data?.streak || 1)} 🔥`, color: '#f59e0b', icon: '🎯' },
          { label: 'Total Questions', value: totalQuestionsSolved, color: '#0d9488', icon: '📚' },
          { label: 'Mock Tests Taken', value: totalMockTestsTaken, color: '#06b6d4', icon: '📝' },
          { label: 'Overall Accuracy', value: `${data?.accuracy || avgTestAccuracy || 0}%`, color: '#14b8a6', icon: '🎯' },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-icon" style={{ background: `${s.color}20`, border: `1px solid ${s.color}30`, fontSize: '1.4rem' }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'Space Grotesk', color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', overflowX: 'auto' }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            padding: '0.45rem 1.1rem', border: 'none', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600,
            background: activeTab === t.id ? 'rgba(13,148,136,0.15)' : 'transparent',
            color: activeTab === t.id ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: activeTab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: 0, transition: 'all 0.18s', whiteSpace: 'nowrap'
          }}>{t.label}</button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          
          {/* Daily Questions Solved Chart */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>📅 Daily Practice Volume (Last 7 Days)</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Questions & Mock Attempts</span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.82rem' }} />
                <Bar dataKey="questions" name="Questions Solved" fill="#0d9488" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Subject Breakdown Cards */}
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.85rem' }}>📚 Subject Performance Breakdown</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              {['Physics', 'Chemistry', 'Mathematics'].map(subj => {
                const subData = subjectBreakdown[subj] || { tests: 0, questions: 0, avgAccuracy: 0 }
                const color = SUBJECT_COLORS[subj] || 'var(--accent)'
                const subjMocks = allMockTests.filter(t => (t.subject || '').toLowerCase().includes(subj.toLowerCase()))
                const subjMockQuestions = subjMocks.reduce((acc, t) => acc + Math.max(1, Math.round((t.total || 20) / 4)), 0)
                const displayTests = Math.max(subData.tests || 0, subjMocks.length)
                const displayQuestions = Math.max(subData.questions || 0, subjMockQuestions)
                const displayAcc = subData.avgAccuracy || (subjMocks.length > 0 ? Math.round(subjMocks.reduce((acc, t) => acc + (t.accuracy || 0), 0) / subjMocks.length) : 0)

                return (
                  <div key={subj} className="card" style={{ padding: '1.25rem', borderLeft: `3px solid ${color}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color }}>{subj}</span>
                      <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: `${color}15`, color, borderRadius: 6, fontWeight: 700 }}>
                        {displayAcc}% Acc
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      <span>Mock Tests Taken:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{displayTests}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                      <span>Questions Solved:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{displayQuestions}</strong>
                    </div>
                    <div className="progress-bar" style={{ height: 6 }}>
                      <div className="progress-fill" style={{ width: `${Math.min(100, displayAcc)}%`, background: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Recent Mock Tests Quick View */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontWeight: 700, fontSize: '1rem', margin: 0 }}>📝 Recent Mock Tests</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '0.2rem 0 0 0' }}>Latest test attempts stored and tracked</p>
              </div>
              {allMockTests.length > 0 && (
                <button 
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveTab('mocktests')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--accent)' }}
                >
                  View All ({allMockTests.length}) <ArrowRight size={14} />
                </button>
              )}
            </div>

            {allMockTests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>No mock tests generated or completed yet.</p>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('mock')}>
                  Take Your First Mock Test
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {allMockTests.slice(0, 5).map((test, idx) => {
                  const testDate = test.date ? new Date(test.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent'
                  const color = SUBJECT_COLORS[test.subject] || 'var(--accent)'
                  const isInProgress = test.status === 'In Progress'
                  const isHigh = !isInProgress && (test.accuracy || 0) >= 75
                  const isMed = !isInProgress && (test.accuracy || 0) >= 50
                  return (
                    <div 
                      key={test.id || idx} 
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '0.85rem 1.1rem', borderRadius: 10, background: 'var(--bg-secondary)',
                        border: '1px solid var(--border)', flexWrap: 'wrap', gap: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color, fontWeight: 700, fontSize: '0.85rem' }}>
                          {test.subject?.charAt(0) || 'M'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{test.chapter || 'Full Syllabus'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{test.subject} • {testDate}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', fontFamily: 'Space Grotesk' }}>
                            {isInProgress ? (
                              <span style={{ color: 'var(--warning)', fontSize: '0.85rem' }}>
                                In Progress ({test.answersCount || 0}/{test.questionsCount || Math.max(1, Math.round(test.total / 4))})
                              </span>
                            ) : (
                              <>{test.score} / {test.total}</>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{isInProgress ? 'Attempted' : 'Score'}</div>
                        </div>
                        <span style={{
                          padding: '0.25rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                          background: isInProgress ? 'rgba(245,158,11,0.15)' : isHigh ? 'rgba(16,185,129,0.15)' : isMed ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                          color: isInProgress ? 'var(--warning)' : isHigh ? 'var(--success)' : isMed ? 'var(--warning)' : 'var(--danger)',
                        }}>
                          {isInProgress ? 'In Progress' : `${test.accuracy || 0}% Acc`}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ── MOCK TESTS TAB ────────────────────────────────────────── */}
      {activeTab === 'mocktests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Mock Test Metrics */}
          <div className="grid-3">
            <div className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>TOTAL COMPLETED</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent)', fontFamily: 'Space Grotesk' }}>{totalMockTestsTaken}</div>
            </div>
            <div className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>AVERAGE ACCURACY</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-2)', fontFamily: 'Space Grotesk' }}>{avgTestAccuracy}%</div>
            </div>
            <div className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>BEST ACCURACY</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b', fontFamily: 'Space Grotesk' }}>{bestTestScore}%</div>
            </div>
          </div>

          {/* Subject Filter Bar */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['All', 'Physics', 'Chemistry', 'Mathematics'].map(s => (
                  <button
                    key={s}
                    onClick={() => setSubjectFilter(s)}
                    style={{
                      padding: '0.35rem 0.85rem', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600,
                      border: `1px solid ${subjectFilter === s ? 'var(--accent)' : 'var(--border)'}`,
                      background: subjectFilter === s ? 'rgba(13,148,136,0.15)' : 'var(--bg-secondary)',
                      color: subjectFilter === s ? 'var(--accent)' : 'var(--text-secondary)',
                      cursor: 'pointer', transition: 'all 0.15s'
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Showing {filteredMockTests.length} tests
              </span>
            </div>

            {/* Mock Tests List */}
            {filteredMockTests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📝</div>
                <h4 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '0.3rem', color: 'var(--text-primary)' }}>No Mock Tests Found</h4>
                <p style={{ fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  {subjectFilter !== 'All' ? `No mock tests recorded under ${subjectFilter}.` : 'You have not taken or generated any mock tests yet.'}
                </p>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('mock')}>
                  Generate a Mock Test Now
                </button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 640 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Subject & Scope</th>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Date & Time</th>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Score / Attempted</th>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Accuracy</th>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '0.75rem 1rem', fontWeight: 600, textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMockTests.map((t, idx) => {
                      const color = SUBJECT_COLORS[t.subject] || 'var(--accent)'
                      const isInProgress = t.status === 'In Progress'
                      const isHigh = !isInProgress && (t.accuracy || 0) >= 75
                      const isMed = !isInProgress && (t.accuracy || 0) >= 50
                      const dateStr = t.date ? new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent'
                      return (
                        <tr key={t.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span style={{ 
                                width: 28, height: 28, borderRadius: 6, background: `${color}15`, 
                                color, display: 'flex', alignItems: 'center', justifyContent: 'center', 
                                fontWeight: 800, fontSize: '0.8rem' 
                              }}>
                                {t.subject?.charAt(0) || 'M'}
                              </span>
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.chapter || 'Full Syllabus'}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.subject}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {dateStr}
                          </td>
                          <td style={{ padding: '1rem', fontWeight: 700, fontFamily: 'Space Grotesk', fontSize: '0.95rem' }}>
                            {isInProgress ? (
                              <span style={{ color: 'var(--warning)', fontSize: '0.85rem' }}>
                                In Progress ({t.answersCount || 0}/{t.questionsCount || Math.max(1, Math.round(t.total / 4))})
                              </span>
                            ) : (
                              <>{t.score} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>/ {t.total}</span></>
                            )}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            {isInProgress ? (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Pending Submit</span>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: 60, height: 6, background: 'var(--bg-card)', borderRadius: 999, overflow: 'hidden' }}>
                                  <div style={{ 
                                    height: '100%', width: `${Math.min(100, t.accuracy || 0)}%`, 
                                    background: isHigh ? 'var(--success)' : isMed ? 'var(--warning)' : 'var(--danger)' 
                                  }} />
                                </div>
                                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{t.accuracy || 0}%</span>
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              padding: '0.25rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                              background: isInProgress ? 'rgba(245,158,11,0.15)' : isHigh ? 'rgba(16,185,129,0.12)' : isMed ? 'rgba(245,158,11,0.12)' : 'rgba(239,68,68,0.12)',
                              color: isInProgress ? 'var(--warning)' : isHigh ? 'var(--success)' : isMed ? 'var(--warning)' : 'var(--danger)',
                            }}>
                              {isInProgress ? 'In Progress' : isHigh ? 'Mastered' : isMed ? 'Good' : 'Needs Work'}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'right' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => navigate('mock')}
                              style={{ fontSize: '0.78rem', color: 'var(--accent)', padding: '0.25rem 0.6rem' }}
                            >
                              {isInProgress ? 'Resume' : 'Test Window'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ── TOPICS TAB ────────────────────────────────────────── */}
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

      {/* ── TRENDS TAB ────────────────────────────────────────── */}
      {activeTab === 'trends' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '1rem' }}>📈 Score Trend (Last 14 Days)</div>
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
    </PremiumGate>
  )
}
