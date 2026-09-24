import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { fetchLatestExamNews, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import toast from 'react-hot-toast'
import { RefreshCw, ExternalLink, Bell, Clock, ShieldCheck, Calendar, CheckCircle2 } from 'lucide-react'

const CATEGORY_COLORS = {
  Dates: '#0d9488',
  Registration: '#06b6d4',
  Pattern: '#f59e0b',
  'Admit Card': '#8b5cf6',
  General: '#94a3b8'
}

export function getUpcomingExamNewsDB(examId = 'jee_main') {
  const currentYear = new Date().getFullYear();
  const nextYear = currentYear + 1;

  if (examId === 'jee_adv') {
    return [
      {
        title: `JEE Advanced ${currentYear} Examination Schedule & Shift Formats`,
        category: 'Dates',
        status: 'Upcoming',
        date: `Upcoming: May ${currentYear}`,
        summary: `Organizing IIT confirms the two-paper compulsory examination schedule (Paper 1: 09:00–12:00 IST, Paper 2: 14:30–17:30 IST). Results determine admission to all 23 IITs.`,
        source: 'IIT JAB Official Circular',
        officialUrl: 'https://jeeadv.ac.in',
        important: true
      },
      {
        title: `Eligibility Criteria & Top 2,50,000 JEE Main Cut-Off Announcement`,
        category: 'Registration',
        status: 'Upcoming',
        date: `Post-JEE Main Session 2 (${currentYear})`,
        summary: `Registration opens exclusively for the top 2,50,000 candidates who clear the category-wise cut-offs in JEE Main. Document verification is strictly online via the official portal.`,
        source: 'Organizing IIT Portal',
        officialUrl: 'https://jeeadv.ac.in',
        important: true
      },
      {
        title: `Updated Question Formats & Partial Marking Guidelines`,
        category: 'Pattern',
        status: 'Ongoing',
        date: `${currentYear} Session Rules`,
        summary: `Information brochure emphasizes precision in numerical value questions (rounded to two decimal places) and outlines negative marking penalties for multi-correct questions.`,
        source: 'JAB Examination Board',
        officialUrl: 'https://jeeadv.ac.in',
        important: false
      },
      {
        title: `Supernumerary Female & Dual Degree Seat Allocations in IITs`,
        category: 'General',
        status: 'Upcoming',
        date: `Upcoming Admission Cycle`,
        summary: `IIT Council announces updated seat matrix for B.Tech + M.Tech integrated dual degrees and supernumerary female candidate seats across premier IITs.`,
        source: 'IIT Council Notice',
        officialUrl: 'https://jeeadv.ac.in',
        important: false
      }
    ];
  }

  // Default: JEE Main (NTA)
  return [
    {
      title: `JEE Main ${currentYear} Session 1 Examination Schedule & Shift Protocol`,
      category: 'Dates',
      status: 'Upcoming',
      date: `Upcoming: January ${currentYear}`,
      summary: `NTA conducts JEE Main Session 1 across nationwide computer-based test (CBT) centers. Shift 1 runs from 09:00 AM–12:00 PM and Shift 2 runs from 03:00 PM–06:00 PM. Check portal for shift guidelines.`,
      source: 'NTA Official Public Notice',
      officialUrl: 'https://jeemain.nta.ac.in',
      important: true
    },
    {
      title: `JEE Main ${currentYear} Session 2 Registration & Correction Window`,
      category: 'Registration',
      status: 'Upcoming',
      date: `Upcoming: Feb – March ${currentYear}`,
      summary: `NTA will open the online registration and form correction window for Session 2. Candidates can register afresh or add Session 2 to their existing application number.`,
      source: 'NTA Information Bulletin',
      officialUrl: 'https://jeemain.nta.ac.in',
      important: true
    },
    {
      title: `Advance City Intimation & Admit Card Release Schedule`,
      category: 'Dates',
      status: 'Ongoing',
      date: `10-14 Days Pre-Exam`,
      summary: `City intimation slips enabling students to check exam city are released first, followed by downloadable admit cards containing exact examination center address and reporting slot.`,
      source: 'NTA Examination Advisory',
      officialUrl: 'https://jeemain.nta.ac.in',
      important: true
    },
    {
      title: `NTA Multi-Shift Percentile Normalization & Tie-Breaking Rules`,
      category: 'Pattern',
      status: 'Ongoing',
      date: `${currentYear} Academic Session`,
      summary: `Raw marks across morning and evening shifts are normalized to 7 decimal places. Tie-breaking prioritizes highest Mathematics NTA score, followed by Physics, Chemistry, and least incorrect ratio.`,
      source: 'NTA Bulletin Circular',
      officialUrl: 'https://jeemain.nta.ac.in',
      important: false
    },
    {
      title: `Mandatory Biometric Logging & Photo-ID Verification at Centers`,
      category: 'General',
      status: 'Ongoing',
      date: `Mandatory on Exam Day`,
      summary: `Aadhaar or government photo-ID authentication with live biometric and iris capture is mandatory at all examination venues to prevent impersonation.`,
      source: 'NTA Exam Security Directorate',
      officialUrl: 'https://jeemain.nta.ac.in',
      important: false
    }
  ];
}

export default function NewsBoard() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const currentYear = new Date().getFullYear()
  
  const cacheKey = `jg_upcoming_news_${selectedExam}_${currentYear}`
  const [news, setNews] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All')

  // Load from cache or fallback database
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || 'null')
      if (saved && Array.isArray(saved) && saved.length > 0) {
        setNews(saved)
      } else {
        setNews(getUpcomingExamNewsDB(selectedExam))
      }
    } catch {
      setNews(getUpcomingExamNewsDB(selectedExam))
    }
    setFilter('All')
  }, [selectedExam, cacheKey])

  const categories = ['All', 'Upcoming', 'Ongoing', 'Dates', 'Registration', 'Pattern']

  const refresh = async () => {
    if (!canQuery(plan)) { 
      toast.error('Daily limit reached! Upgrade to Pro for unlimited AI refresh.')
      navigate('settings')
      return 
    }
    setLoading(true)
    try {
      const data = await fetchLatestExamNews(selectedExam)
      if (data?.news?.length) { 
        setNews(data.news)
        localStorage.setItem(cacheKey, JSON.stringify(data.news))
        toast.success(`Upcoming ${examConfig?.name} schedule refreshed!`) 
      } else {
        toast.error('No new upcoming announcements found')
      }
    } catch (e) { 
      toast.error(e.message) 
    } finally { 
      setLoading(false) 
    }
  }

  const filtered = filter === 'All' 
    ? news 
    : filter === 'Upcoming'
    ? news.filter(n => (n.status || '').toLowerCase().includes('upcoming'))
    : filter === 'Ongoing'
    ? news.filter(n => (n.status || '').toLowerCase().includes('ongoing') || (n.status || '').toLowerCase().includes('active'))
    : news.filter(n => n.category === filter)

  const important = news.filter(n => n.important)
  const officialUrl = selectedExam === 'jee_adv' ? 'https://jeeadv.ac.in' : 'https://jeemain.nta.ac.in'

  const targetDateStr = examConfig?.targetDate
  const daysRemaining = targetDateStr ? Math.max(0, Math.ceil((new Date(targetDateStr) - new Date()) / (1000 * 60 * 60 * 24))) : null

  return (
    <div className="page-body" style={{ maxWidth: 960 }}>
      {/* Page Title & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 800 }}>
            📰 {examConfig?.name} Upcoming & Active Schedules
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            Live official exam schedules, active registration alerts, and NTA guidelines for the {currentYear}/{currentYear + 1} cycle.
          </p>
        </div>
        <button 
          className="btn btn-secondary btn-sm" 
          onClick={refresh} 
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          {loading ? 'Fetching Upcoming Updates...' : 'AI Live Refresh'}
        </button>
      </div>

      {/* Real-time Status & Countdown Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(13,148,136,0.12), rgba(6,182,212,0.08))',
        border: '1px solid rgba(13,148,136,0.25)',
        borderRadius: 12,
        padding: '1rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'rgba(13,148,136,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--accent)'
          }}>
            <Clock size={19} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              ⚡ Live Notice Board: {currentYear} / {currentYear + 1} Examination Sessions
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
              Exclusively tracking upcoming & active exam schedules. All past/concluded sessions are excluded.
            </div>
          </div>
        </div>
        {daysRemaining !== null && (
          <div style={{
            padding: '0.4rem 0.85rem',
            borderRadius: 8,
            background: 'rgba(245,158,11,0.15)',
            border: '1px solid rgba(245,158,11,0.3)',
            color: '#f59e0b',
            fontWeight: 700,
            fontSize: '0.82rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}>
            <Calendar size={14} /> {daysRemaining} Days to {examConfig?.shortName || 'Exam'}
          </div>
        )}
      </div>

      <QueryLimitBanner />

      {/* Urgent Alerts */}
      {important.length > 0 && (
        <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {important.slice(0, 2).map((n, i) => (
            <div key={i} className="alert alert-warning" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <Bell size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--warning)' }} />
              <div>
                <strong style={{ fontSize: '0.92rem' }}>{n.title}</strong>
                <div style={{ fontSize: '0.83rem', marginTop: '0.25rem', opacity: 0.9, lineHeight: 1.5 }}>
                  {n.summary}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category & Status Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {categories.map(c => (
          <button 
            key={c} 
            onClick={() => setFilter(c)} 
            style={{
              padding: '0.35rem 0.9rem', borderRadius: 999, fontSize: '0.8rem', fontWeight: 600,
              border: `1px solid ${filter === c ? (CATEGORY_COLORS[c] || 'var(--accent)') : 'var(--border)'}`,
              background: filter === c ? `${CATEGORY_COLORS[c] || 'var(--accent)'}20` : 'var(--bg-secondary)',
              color: filter === c ? (CATEGORY_COLORS[c] || 'var(--accent)') : 'var(--text-secondary)',
              cursor: 'pointer', transition: 'all 0.18s'
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {/* News Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filtered.map((n, i) => {
          const isOngoing = (n.status || '').toLowerCase().includes('ongoing') || (n.status || '').toLowerCase().includes('active')
          return (
            <div key={i} className="news-card" style={{ padding: '1.25rem' }}>
              <div className="news-dot" style={{ background: isOngoing ? 'var(--success)' : (CATEGORY_COLORS[n.category] || 'var(--accent)'), marginTop: 6 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                  <h3 style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.4, margin: 0, color: 'var(--text-primary)' }}>
                    {n.title}
                  </h3>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    {isOngoing ? (
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: 999, fontSize: '0.68rem', fontWeight: 700, background: 'rgba(16,185,129,0.15)', color: 'var(--success)', border: '1px solid rgba(16,185,129,0.3)' }}>
                        🟢 ACTIVE / ONGOING
                      </span>
                    ) : (
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: 999, fontSize: '0.68rem', fontWeight: 700, background: 'rgba(6,182,212,0.15)', color: 'var(--accent-3)', border: '1px solid rgba(6,182,212,0.3)' }}>
                        🔵 UPCOMING
                      </span>
                    )}
                    {n.important && (
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: 999, fontSize: '0.68rem', fontWeight: 700, background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}>
                        CRITICAL
                      </span>
                    )}
                  </div>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.85rem' }}>
                  {n.summary}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <span style={{ padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', background: `${CATEGORY_COLORS[n.category] || 'var(--accent)'}20`, color: CATEGORY_COLORS[n.category] || 'var(--accent)', fontWeight: 600 }}>
                    {n.category || 'General'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    🏛️ {n.source}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    📅 {n.date}
                  </span>
                  <a 
                    href={n.officialUrl || officialUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--accent)', textDecoration: 'none', marginLeft: 'auto', fontWeight: 600 }}
                  >
                    Official Portal <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Official Verification Footnote */}
      <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        📌 <strong>Official Conducting Authorities:</strong> Always cross-reference updates directly with <a href="https://jeemain.nta.ac.in" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>jeemain.nta.ac.in</a> and <a href="https://jeeadv.ac.in" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>jeeadv.ac.in</a>.
      </div>
    </div>
  )
}
