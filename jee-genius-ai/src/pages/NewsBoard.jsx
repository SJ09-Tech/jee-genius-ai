import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { fetchLatestJEENews, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import toast from 'react-hot-toast'
import { RefreshCw, Zap, ExternalLink, Bell } from 'lucide-react'

const CATEGORY_COLORS = {
  Dates: '#0d9488', Results: '#10b981', Pattern: '#f59e0b',
  Registration: '#06b6d4', General: '#94a3b8'
}

const STATIC_NEWS = [
  { title: 'JEE Main 2025 Session 1 Registration Open', category: 'Registration', date: 'Nov 2024', summary: 'NTA has opened registrations for JEE Main 2025 Session 1. Last date to apply is December 22, 2024. Apply at jeemain.nta.ac.in', source: 'NTA Official', important: true },
  { title: 'JEE Main 2025 Exam Dates Announced', category: 'Dates', date: 'Nov 2024', summary: 'JEE Main 2025 Session 1 will be held in January 2025. Session 2 in April 2025. Check official NTA website for exact dates.', source: 'NTA Official', important: true },
  { title: 'JEE Advanced 2025 to be Conducted by IIT Kanpur', category: 'General', date: 'Oct 2024', summary: 'IIT Kanpur has been announced as the organizing institute for JEE Advanced 2025. The exam pattern remains unchanged.', source: 'JEE Official', important: true },
  { title: 'No Change in JEE Main Paper Pattern for 2025', category: 'Pattern', date: 'Oct 2024', summary: 'NTA confirms the JEE Main 2025 paper pattern remains the same: 90 questions (75 to attempt), total 300 marks across Physics, Chemistry, Maths.', source: 'NTA Official', important: false },
  { title: 'NTA Releases IIT-PAL Free Video Lectures', category: 'General', date: 'Sep 2024', summary: 'NTA has released free video lectures by IIT professors on its website for JEE/NEET aspirants. Access at nta.ac.in under IIT-PAL section.', source: 'NTA Official', important: false },
  { title: 'JEE Mains Normalization Process Explained', category: 'General', date: 'Aug 2024', summary: 'NTA explains the normalization formula used for multi-session JEE Main. Percentile scores are used instead of raw marks for ranking.', source: 'NTA Official', important: false },
  { title: 'JoSAA 2025 Counselling Schedule', category: 'Dates', date: 'Jun 2025 (est.)', summary: 'JoSAA counselling for IITs/NITs/IIITs expected in June-July 2025 after JEE Advanced results. Keep documents ready.', source: 'JEE Official', important: true },
]

export default function NewsBoard() {
  const { user, navigate } = useApp()
  const plan = user?.plan || 'free'
  const [news, setNews] = useState(STATIC_NEWS)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All')

  const categories = ['All', 'Dates', 'Registration', 'Results', 'Pattern', 'General']

  const refresh = async () => {
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro for unlimited AI refresh.'); navigate('settings'); return }
    setLoading(true)
    try {
      const data = await fetchLatestJEENews()
      if (data?.news?.length) { setNews(data.news); toast.success('News updated by AI!') }
      else toast.error('No new updates found')
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  const filtered = filter === 'All' ? news : news.filter(n => n.category === filter)
  const important = news.filter(n => n.important)

  return (
    <div className="page-body" style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📰 NTA News & JEE Updates</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Official exam dates, results, registration, and pattern changes.</p>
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
