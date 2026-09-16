import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { fetchLatestExamNews, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import toast from 'react-hot-toast'
import { RefreshCw, Zap, ExternalLink, Bell } from 'lucide-react'

const CATEGORY_COLORS = {
  Dates: '#0d9488', Results: '#10b981', Pattern: '#f59e0b',
  Registration: '#06b6d4', General: '#94a3b8'
}

const EXAM_NEWS_DB = {
  jee_main: [
    { title: 'JEE Main 2026 Session 1 Registration Announced', category: 'Registration', date: 'Nov 2025', summary: 'NTA has scheduled JEE Main 2026 Session 1 for January. Check official portal at jeemain.nta.nic.in for eligibility & syllabus.', source: 'NTA Official', important: true },
    { title: 'JEE Main Scoring & Tie-Breaking Criteria Update', category: 'Pattern', date: 'Oct 2025', summary: 'NTA confirms standard percentile normalization across multi-shift sessions. Age & application number tie-breaker refined.', source: 'NTA Bulletin', important: false },
    { title: 'JEE Advanced Eligibility Criteria Retained', category: 'Dates', date: 'Sep 2025', summary: 'Top 2,50,000 candidates from JEE Main will be eligible to appear for JEE Advanced. Check organizing IIT website for updates.', source: 'JAB Official', important: true },
    { title: 'JoSAA Counselling Process & Document Checklist', category: 'General', date: 'Aug 2025', summary: 'Ensure Category and State of Eligibility certificates are updated before registration starts.', source: 'JoSAA Portal', important: false }
  ],
  jee_adv: [
    { title: 'JEE Advanced Examination Schedule Released', category: 'Dates', date: 'Dec 2025', summary: 'Organizing IIT releases two-paper schedule (Paper 1: 9AM-12PM, Paper 2: 2:30PM-5:30PM). Both papers are mandatory.', source: 'IIT JAB', important: true },
    { title: 'New Architecture & Engineering Programs Added in IITs', category: 'General', date: 'Nov 2025', summary: 'Several IITs introduce new B.Tech specializations in AI & Data Science through JEE Advanced ranking.', source: 'IIT Council', important: false },
    { title: 'JEE Advanced Syllabus & Marking Scheme Released', category: 'Pattern', date: 'Oct 2025', summary: 'Comprehensive brochure released detailing multi-correct, integer, and matching list question schemes.', source: 'Organizing IIT', important: true },
    { title: 'Foreign National & OCI Candidate Guidelines for IIT Admissions', category: 'Registration', date: 'Sep 2025', summary: 'Supernumerary seat matrix and registration timelines published for foreign passport holders.', source: 'JAB Portal', important: false }
  ]
}

export default function NewsBoard() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  
  const defaultNews = EXAM_NEWS_DB[selectedExam] || EXAM_NEWS_DB.jee_main
  const [news, setNews] = useState(defaultNews)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    setNews(EXAM_NEWS_DB[selectedExam] || EXAM_NEWS_DB.jee_main)
    setFilter('All')
  }, [selectedExam])

  const categories = ['All', 'Dates', 'Registration', 'Results', 'Pattern', 'General']

  const refresh = async () => {
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro for unlimited AI refresh.'); navigate('settings'); return }
    setLoading(true)
    try {
      const data = await fetchLatestExamNews(selectedExam)
      if (data?.news?.length) { setNews(data.news); toast.success(`${examConfig?.name} news updated by AI!`) }
      else toast.error('No new updates found')
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  const filtered = filter === 'All' ? news : news.filter(n => n.category === filter)
  const important = news.filter(n => n.important)

  return (
    <div className="page-body" style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📰 {examConfig?.name} News & Official Updates</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Official exam dates, registration schedules, syllabus circulars, and notifications for {examConfig?.name}.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={refresh} disabled={loading}>
          {loading ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <RefreshCw size={14} />}
          {loading ? 'Updating...' : 'AI Refresh'}
        </button>
      </div>

      <QueryLimitBanner />

      {/* Important alerts */}
      {important.length > 0 && (
        <div style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {important.slice(0, 2).map((n, i) => (
            <div key={i} className="alert alert-warning">
              <Bell size={16} style={{ flexShrink: 0 }} />
              <div>
                <strong>{n.title}</strong>
                <div style={{ fontSize: '0.83rem', marginTop: '0.3rem', opacity: 0.9 }}>{n.summary}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category filter */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {categories.map(c => (
          <button key={c} onClick={() => setFilter(c)} style={{
            padding: '0.35rem 0.9rem', borderRadius: 999, fontSize: '0.8rem', fontWeight: 600,
            border: `1px solid ${filter === c ? (CATEGORY_COLORS[c] || 'var(--accent)') : 'var(--border)'}`,
            background: filter === c ? `${CATEGORY_COLORS[c] || 'var(--accent)'}20` : 'transparent',
            color: filter === c ? (CATEGORY_COLORS[c] || 'var(--accent)') : 'var(--text-secondary)',
            cursor: 'pointer', transition: 'all 0.2s'
          }}>{c}</button>
        ))}
      </div>

      {/* News list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filtered.map((n, i) => (
          <div key={i} className="news-card">
            <div className="news-dot" style={{ background: CATEGORY_COLORS[n.category] || 'var(--accent)', marginTop: 6 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.93rem', lineHeight: 1.4 }}>{n.title}</h3>
                {n.important && (
                  <span style={{ padding: '0.15rem 0.5rem', borderRadius: 999, fontSize: '0.68rem', fontWeight: 700, background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', flexShrink: 0 }}>IMPORTANT</span>
                )}
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.75rem' }}>{n.summary}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', background: `${CATEGORY_COLORS[n.category] || 'var(--accent)'}20`, color: CATEGORY_COLORS[n.category] || 'var(--accent)', fontWeight: 600 }}>{n.category}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{n.source}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>📅 {n.date}</span>
                <a href="https://jeemain.nta.ac.in" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--accent)', textDecoration: 'none', marginLeft: 'auto' }}>
                  Official Site <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        📌 Always verify information at <a href="https://jeemain.nta.ac.in" target="_blank" rel="noopener" style={{ color: 'var(--accent)' }}>jeemain.nta.ac.in</a> and <a href="https://jeeadv.ac.in" target="_blank" rel="noopener" style={{ color: 'var(--accent)' }}>jeeadv.ac.in</a>
      </div>
    </div>
  )
}
