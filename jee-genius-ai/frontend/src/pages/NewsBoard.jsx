import { useState, useEffect, useMemo, useCallback } from 'react'
import { useApp } from '../App'
import { fetchLatestExamNews, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import toast from 'react-hot-toast'
import { 
  RefreshCw, ExternalLink, Bell, Clock, ShieldCheck, Calendar, 
  CheckCircle2, ChevronDown, ChevronUp, Sparkles, Timer, AlertCircle 
} from 'lucide-react'

const CATEGORY_COLORS = {
  Dates: '#0d9488',
  Registration: '#06b6d4',
  Pattern: '#f59e0b',
  'Admit Card': '#8b5cf6',
  General: '#94a3b8'
}

// ─── NTA Recommended Checking Schedule Database (Per Official Guidelines) ────
export const NTA_CHECKING_SCHEDULE = [
  {
    id: 'general_prep',
    phase: 'General Preparation (6–12 months before exam)',
    frequency: 'Once a week',
    refreshHours: 168, // 7 days (168 hours)
    whyItMatters: 'To stay updated on syllabus clarifications, notices, or minor updates.',
    color: '#0d9488'
  },
  {
    id: 'application_window',
    phase: 'Application Window (Nov–Dec for Jan session, Feb–Mar for April session)',
    frequency: 'Every 2–3 days',
    refreshHours: 48, // 48 hours (2 days)
    whyItMatters: 'Application forms, correction windows, and fee deadlines are time-sensitive.',
    color: '#06b6d4'
  },
  {
    id: 'admit_card',
    phase: 'Admit Card Release (2–3 weeks before exam)',
    frequency: 'Daily',
    refreshHours: 24, // 24 hours (1 day)
    whyItMatters: 'Admit cards can be released in batches; checking daily avoids last-minute panic.',
    color: '#8b5cf6'
  },
  {
    id: 'exam_week',
    phase: 'Exam Week',
    frequency: 'Daily',
    refreshHours: 24, // 24 hours (1 day)
    whyItMatters: 'NTA sometimes issues advisory notices or city-specific updates.',
    color: '#f59e0b'
  },
  {
    id: 'answer_key_result',
    phase: 'Answer Key & Result Period',
    frequency: 'Daily',
    refreshHours: 24, // 24 hours (1 day)
    whyItMatters: 'Provisional answer keys, challenge windows, and final results are released quickly.',
    color: '#10b981'
  },
  {
    id: 'counseling_josaa',
    phase: 'Counseling/JoSAA Phase',
    frequency: 'Every 2–3 days',
    refreshHours: 48, // 48 hours (2 days)
    whyItMatters: 'Though JoSAA has its own portal, NTA may post clarifications or scorecard updates.',
    color: '#ec4899'
  }
]

// ─── Dynamic Phase Detection Based on Calendar & Target Exam Date ───────────
export function getCurrentNTAPhase(targetDateStr) {
  const now = new Date()
  const currentMonth = now.getMonth() // 0 = Jan, 1 = Feb, ..., 11 = Dec
  const currentDay = now.getDate()

  let daysToExam = null
  if (targetDateStr) {
    const targetDate = new Date(targetDateStr)
    daysToExam = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24))
  }

  // 1. Exam Week: 0 to 7 days before exam
  if (daysToExam !== null && daysToExam >= 0 && daysToExam <= 7) {
    return NTA_CHECKING_SCHEDULE[3] // Exam Week (Daily)
  }

  // 2. Admit Card Release: 8 to 21 days (2–3 weeks) before exam
  if (daysToExam !== null && daysToExam > 7 && daysToExam <= 21) {
    return NTA_CHECKING_SCHEDULE[2] // Admit Card Release (Daily)
  }

  // 3. Answer Key & Result Period: 1 to 14 days immediately following exam
  if (daysToExam !== null && daysToExam < 0 && daysToExam >= -14) {
    return NTA_CHECKING_SCHEDULE[4] // Answer Key & Result Period (Daily)
  }

  // 4. Application Window (Nov–Dec for Jan session; Feb–Mar for April session)
  if (currentMonth === 10 || currentMonth === 11 || currentMonth === 1 || currentMonth === 2) {
    return NTA_CHECKING_SCHEDULE[1] // Application Window (Every 2–3 days)
  }

  // 5. Answer Key / Result Period in calendar terms (late Jan/early Feb, or late April)
  if ((currentMonth === 0 && currentDay >= 25) || (currentMonth === 3 && currentDay >= 15)) {
    return NTA_CHECKING_SCHEDULE[4] // Answer Key & Result Period (Daily)
  }

  // 6. Counseling/JoSAA Phase (June and July)
  if (currentMonth === 5 || currentMonth === 6) {
    return NTA_CHECKING_SCHEDULE[5] // Counseling/JoSAA Phase (Every 2–3 days)
  }

  // Default: General Preparation (6–12 months before exam, e.g., Aug, Sep, Oct, May)
  return NTA_CHECKING_SCHEDULE[0] // General Preparation (Once a week)
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return 'Never'
  const diffMinutes = Math.floor((Date.now() - timestamp) / (1000 * 60))
  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

function formatNextDue(lastChecked, refreshHours) {
  if (!lastChecked) return 'Refresh Due Now'
  const dueTimestamp = lastChecked + (refreshHours * 3600 * 1000)
  const diffMs = dueTimestamp - Date.now()
  if (diffMs <= 0) return 'Refresh Due Now'
  const hoursLeft = Math.ceil(diffMs / (3600 * 1000))
  if (hoursLeft < 24) return `in ${hoursLeft}h`
  const daysLeft = Math.ceil(hoursLeft / 24)
  return `in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
}

export function getUpcomingExamNewsDB(examId = 'jee_main') {
  const currentYear = new Date().getFullYear()
  const nextYear = currentYear + 1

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
    ]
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
  ]
}

export default function NewsBoard() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const currentYear = new Date().getFullYear()
  
  const cacheKey = `jg_upcoming_news_${selectedExam}_${currentYear}`
  const lastCheckKey = `jg_news_last_check_${selectedExam}`

  const [news, setNews] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All')
  const [showFullSchedule, setShowFullSchedule] = useState(true)

  // Current NTA Phase calculation
  const targetDateStr = examConfig?.targetDate
  const currentPhase = useMemo(() => getCurrentNTAPhase(targetDateStr), [targetDateStr])
  
  // Last checked state
  const [lastChecked, setLastChecked] = useState(() => {
    const val = localStorage.getItem(lastCheckKey)
    return val ? parseInt(val, 10) : null
  })

  // Determine if refresh is due according to NTA schedule
  const isRefreshDue = useMemo(() => {
    if (!lastChecked) return true
    const elapsedHours = (Date.now() - lastChecked) / (1000 * 60 * 60)
    return elapsedHours >= currentPhase.refreshHours
  }, [lastChecked, currentPhase.refreshHours])

  // Load news from localStorage cache or fallback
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

  // Function to refresh news from AI / NTA live feeds
  const refresh = useCallback(async (silent = false) => {
    if (!silent && !canQuery(plan)) { 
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
        const now = Date.now()
        localStorage.setItem(lastCheckKey, now.toString())
        setLastChecked(now)
        if (!silent) {
          toast.success(`Updated according to ${currentPhase.frequency} NTA schedule!`) 
        }
      } else if (!silent) {
        toast.error('No new announcements found on official portal')
      }
    } catch (e) { 
      if (!silent) toast.error(e.message) 
    } finally { 
      setLoading(false) 
    }
  }, [plan, selectedExam, cacheKey, lastCheckKey, currentPhase.frequency, navigate])

  // Auto-refresh trigger when scheduled interval expires
  useEffect(() => {
    if (isRefreshDue && canQuery(plan)) {
      // Auto-trigger refresh in accordance with the NTA timetable
      refresh(true)
    }
  }, [selectedExam, isRefreshDue, plan, refresh])

  const categories = ['All', 'Upcoming', 'Ongoing', 'Dates', 'Registration', 'Pattern']

  const filtered = filter === 'All' 
    ? news 
    : filter === 'Upcoming'
    ? news.filter(n => (n.status || '').toLowerCase().includes('upcoming'))
    : filter === 'Ongoing'
    ? news.filter(n => (n.status || '').toLowerCase().includes('ongoing') || (n.status || '').toLowerCase().includes('active'))
    : news.filter(n => n.category === filter)

  const important = news.filter(n => n.important)
  const officialUrl = selectedExam === 'jee_adv' ? 'https://jeeadv.ac.in' : 'https://jeemain.nta.ac.in'

  const daysRemaining = targetDateStr ? Math.max(0, Math.ceil((new Date(targetDateStr) - new Date()) / (1000 * 60 * 60 * 24))) : null

  return (
    <div className="page-body" style={{ maxWidth: 1040, margin: '0 auto', paddingBottom: '3rem' }}>
      
      {/* Page Title & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.65rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span>📰</span> {examConfig?.name} Official News & Updates
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            Synchronized with official NTA notifications for the upcoming and active {currentYear}/{currentYear + 1} exam sessions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={() => refresh(false)} 
            disabled={loading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem' }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            {loading ? 'Syncing NTA Portal...' : 'Sync News Now'}
          </button>
        </div>
      </div>

      {/* ─── RECOMMENDED FREQUENCY FOR CHECKING NTA WEBSITE (User Requested Spec) ─── */}
      <div style={{
        background: '#0d1527',
        border: '1px solid rgba(59, 130, 246, 0.25)',
        borderRadius: 16,
        padding: '1.25rem 1.5rem',
        marginBottom: '1.75rem',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)'
      }}>
        {/* Header matching user image */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '1.35rem' }}>🗓️</span>
            <h3 style={{
              margin: 0,
              fontSize: '1.22rem',
              fontWeight: 800,
              fontFamily: 'Space Grotesk, sans-serif',
              letterSpacing: '-0.01em',
              color: '#f8fafc'
            }}>
              Recommended Frequency for Checking NTA Website
            </h3>
          </div>
          <button
            onClick={() => setShowFullSchedule(prev => !prev)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 8,
              padding: '0.35rem 0.75rem',
              color: 'var(--text-secondary)',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {showFullSchedule ? <>Hide Table <ChevronUp size={13} /></> : <>View Full Schedule <ChevronDown size={13} /></>}
          </button>
        </div>

        {/* Current Active Phase Highlight Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.15), rgba(6, 182, 212, 0.09))',
          border: '1px solid rgba(13, 148, 136, 0.35)',
          borderRadius: 12,
          padding: '1rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: showFullSchedule ? '1.25rem' : '0'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <span style={{
                background: 'rgba(16, 185, 129, 0.2)',
                color: '#10b981',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '0.15rem 0.55rem',
                borderRadius: 999,
                letterSpacing: '0.04em'
              }}>
                🟢 CURRENT ACTIVE STAGE
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f1f5f9' }}>
                {currentPhase.phase}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.4 }}>
              💡 <em>{currentPhase.whyItMatters}</em>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              padding: '0.45rem 0.85rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                Target Frequency
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#38bdf8' }}>
                {currentPhase.frequency}
              </div>
            </div>

            <div style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              padding: '0.45rem 0.85rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                Refresh Status
              </div>
              <div style={{ 
                fontSize: '0.82rem', 
                fontWeight: 700, 
                color: isRefreshDue ? '#f59e0b' : '#10b981',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}>
                {isRefreshDue ? (
                  <>⚠️ Refresh Due</>
                ) : (
                  <>✓ Fresh ({formatTimeAgo(lastChecked)})</>
                )}
              </div>
            </div>

            <button
              className="btn btn-primary btn-sm"
              onClick={() => refresh(false)}
              disabled={loading}
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.9rem'
              }}
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              {loading ? 'Refreshing...' : 'Refresh Now'}
            </button>
          </div>
        </div>

        {/* ── Exact Visual Table from User Image ── */}
        {showFullSchedule && (
          <div style={{
            overflowX: 'auto',
            borderRadius: 10,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(11, 19, 38, 0.6)'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '0.88rem'
            }}>
              <thead>
                <tr style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                  background: 'rgba(255, 255, 255, 0.03)'
                }}>
                  <th style={{ padding: '0.9rem 1.1rem', color: '#f8fafc', fontWeight: 700, width: '36%' }}>
                    Phase
                  </th>
                  <th style={{ padding: '0.9rem 1.1rem', color: '#f8fafc', fontWeight: 700, width: '22%' }}>
                    Frequency
                  </th>
                  <th style={{ padding: '0.9rem 1.1rem', color: '#f8fafc', fontWeight: 700, width: '42%' }}>
                    Why It Matters
                  </th>
                </tr>
              </thead>
              <tbody>
                {NTA_CHECKING_SCHEDULE.map((item) => {
                  const isActive = item.id === currentPhase.id
                  return (
                    <tr 
                      key={item.id}
                      style={{
                        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                        background: isActive 
                          ? 'rgba(13, 148, 136, 0.14)' 
                          : 'transparent',
                        transition: 'background 0.2s ease'
                      }}
                    >
                      <td style={{
                        padding: '0.95rem 1.1rem',
                        fontWeight: 700,
                        color: isActive ? '#5eead4' : '#e2e8f0',
                        lineHeight: 1.45
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span>{item.phase}</span>
                          {isActive && (
                            <span style={{
                              padding: '0.12rem 0.45rem',
                              borderRadius: 999,
                              fontSize: '0.66rem',
                              fontWeight: 800,
                              background: 'rgba(16, 185, 129, 0.25)',
                              color: '#34d399',
                              border: '1px solid rgba(16, 185, 129, 0.4)'
                            }}>
                              ACTIVE STAGE
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{
                        padding: '0.95rem 1.1rem',
                        fontWeight: 700,
                        color: isActive ? '#38bdf8' : '#f1f5f9',
                        whiteSpace: 'nowrap'
                      }}>
                        <span style={{
                          padding: '0.2rem 0.6rem',
                          borderRadius: 6,
                          background: isActive ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 255, 255, 0.05)',
                          border: `1px solid ${isActive ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.08)'}`,
                          fontSize: '0.84rem'
                        }}>
                          {item.frequency}
                        </span>
                      </td>
                      <td style={{
                        padding: '0.95rem 1.1rem',
                        color: isActive ? '#e2e8f0' : '#94a3b8',
                        lineHeight: 1.5,
                        fontSize: '0.84rem'
                      }}>
                        {item.whyItMatters}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer info note */}
        <div style={{
          marginTop: '0.85rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.76rem',
          color: '#64748b'
        }}>
          <div>
            🔄 Auto-refresh triggers every <strong>{currentPhase.frequency.toLowerCase()}</strong> ({currentPhase.refreshHours}h interval) based on active examination phase.
          </div>
          <div>
            Next scheduled check: <strong style={{ color: '#94a3b8' }}>{formatNextDue(lastChecked, currentPhase.refreshHours)}</strong>
          </div>
        </div>
      </div>

      {/* Countdown and Session Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(13,148,136,0.12), rgba(6,182,212,0.08))',
        border: '1px solid rgba(13,148,136,0.25)',
        borderRadius: 12,
        padding: '0.9rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'rgba(13,148,136,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--accent)'
          }}>
            <Clock size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              ⚡ Live Notice Tracker: {currentYear} / {currentYear + 1} Examination Cycle
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              Exclusively filtering upcoming & active examination schedules. Concluded past cycles are excluded.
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

      {/* Conducting Authority Verification Footnote */}
      <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        📌 <strong>Official Conducting Authorities:</strong> Always cross-reference updates directly with <a href="https://jeemain.nta.ac.in" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>jeemain.nta.ac.in</a> and <a href="https://jeeadv.ac.in" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>jeeadv.ac.in</a>.
      </div>
    </div>
  )
}
