import { useApp } from '../App'
import { Menu, Bell, Search, Zap, X, MessageSquare, Send } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { ShareButton } from './ShareModal'

import { API_BASE_URL as API, getAuthToken as token } from '../utils/apiConfig'

export default function TopBar({ onMenuClick }) {
  const { page, user, selectedExam, setSelectedExam, examConfig, examsConfig, navigate } = useApp()
  const [notifications, setNotifications] = useState([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [showExamDropdown, setShowExamDropdown] = useState(false)
  const [feedbackType, setFeedbackType] = useState('compliment')
  const [feedbackMsg, setFeedbackMsg] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  
  const notifRef = useRef(null)
  const examRef = useRef(null)

  useEffect(() => {
    fetchNotifications()
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifs(false)
      }
      if (examRef.current && !examRef.current.contains(event.target)) {
        setShowExamDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API}/api/system/notifications`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
      }
    } catch (e) { /* silent */ }
  }

  const handleFeedbackSubmit = async () => {
    if (!feedbackMsg.trim()) return
    setSubmittingFeedback(true)
    try {
      const res = await fetch(`${API}/api/system/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ category: feedbackType, comment: feedbackMsg })
      })
      if (res.ok) {
        toast.success('Feedback submitted! Thank you.')
        setShowFeedback(false)
        setFeedbackMsg('')
      } else {
        toast.error('Failed to submit feedback')
      }
    } catch (e) {
      toast.error('Network error')
    } finally {
      setSubmittingFeedback(false)
    }
  }

  const titles = {
    dashboard: 'Dashboard',
    tutor: 'AI Tutor',
    formulas: 'Formula Sheets',
    pyq: 'PYQ Analyzer',
    mock: 'Mock Test',
    mindmap: 'Mind Maps',
    notes: 'Short Notes',
    news: 'News & Exam Updates',
    settings: 'Settings',
    practice: 'Practice Window',
    weak: 'Weak Topics Diagnostic',
    analytics: 'Analytics & Insights',
    planner: 'AI Study Planner',
    bookmarks: 'Bookmarks',
    'admin-kb': 'Admin Control Panel',
    'my-notes': 'My Study Notes',
    ncert: 'NCERT & Reference Library'
  }

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(15,15,26,0.85)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border)',
      padding: '0.75rem 1.5rem',
      display: 'flex', alignItems: 'center', gap: '1rem'
    }}>
      <button className="hamburger" onClick={onMenuClick} aria-label="Toggle menu">
        <Menu size={22} />
      </button>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
        <img 
          src="/logo.png" 
          alt="JEE Genius AI" 
          style={{
            width: 32, height: 32, borderRadius: 8,
            objectFit: 'cover', flexShrink: 0,
            boxShadow: '0 0 10px rgba(6,182,212,0.3)',
            border: '1px solid rgba(6,182,212,0.3)',
            cursor: 'pointer'
          }}
          onClick={() => navigate?.('dashboard')}
          title="JEE Genius AI Dashboard"
        />
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontFamily: 'Space Grotesk', fontSize: '1.05rem', fontWeight: 700, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {titles[page] || 'JEE Genius AI'}
          </h1>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Target: <strong style={{ color: examConfig?.color || 'var(--accent)' }}>{examConfig?.name || 'JEE Main'}</strong>
          </div>
        </div>

        {/* ── Dynamic Multi-Exam Switcher Pill ── */}
        <div style={{ position: 'relative', flexShrink: 0 }} ref={examRef}>
          <button 
            onClick={() => setShowExamDropdown(!showExamDropdown)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              background: 'var(--bg-secondary)', border: `1px solid ${examConfig?.color || 'var(--border)'}50`,
              padding: '0.35rem 0.85rem', borderRadius: 999,
              fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)',
              cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: `0 2px 8px ${examConfig?.color || '#000'}15`
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = examConfig?.color || 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = `${examConfig?.color || 'var(--border)'}50`}
          >
            <span style={{ fontSize: '0.9rem' }}>{examConfig?.icon || '🎯'}</span>
            <span>{examConfig?.shortName || 'JEE'}</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.6 }}>▼</span>
          </button>

          {showExamDropdown && (
            <div style={{
              position: 'absolute', top: '120%', left: 0, width: 260,
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: '0.75rem', boxShadow: '0 12px 36px rgba(0,0,0,0.6)',
              zIndex: 100, overflow: 'hidden', animation: 'fade-in 0.2s ease-out',
              padding: '0.5rem'
            }}>
              <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Switch Target Exam
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {Object.values(examsConfig || {}).map(ex => {
                  const isActive = selectedExam === ex.id
                  return (
                    <button
                      key={ex.id}
                      onClick={() => {
                        setSelectedExam(ex.id)
                        setShowExamDropdown(false)
                        toast.success(`Switched target exam to ${ex.name}!`)
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '0.6rem 0.75rem', borderRadius: 8,
                        background: isActive ? `${ex.color}18` : 'transparent',
                        border: isActive ? `1px solid ${ex.color}40` : '1px solid transparent',
                        cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s'
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-card)' }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span style={{ fontSize: '1.2rem' }}>{ex.icon}</span>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: isActive ? 700 : 500, color: isActive ? ex.color : 'var(--text-primary)' }}>
                            {ex.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {ex.tagline}
                          </div>
                        </div>
                      </div>
                      {isActive && (
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: ex.color }} />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        {user?.plan === 'free' && (
          <div className="topbar-hide-mobile" style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
            padding: '0.3rem 0.75rem', borderRadius: '999px',
            fontSize: '0.75rem', color: 'var(--warning)', fontWeight: 600
          }}>
            <Zap size={12} />
            Free Plan
          </div>
        )}
        <ShareButton 
          variant="ghost" 
          size="sm" 
          label="Share" 
          className="topbar-hide-mobile" 
          examName={examConfig?.name}
          style={{ marginRight: '0.25rem' }} 
        />
        <button className="btn btn-secondary btn-sm topbar-hide-mobile" onClick={() => setShowFeedback(true)} style={{ marginRight: '0.5rem' }}>
          <MessageSquare size={14} /> Feedback
        </button>
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button className="btn btn-ghost" onClick={() => setShowNotifs(!showNotifs)} style={{ padding: '0.5rem', borderRadius: '50%', position: 'relative' }}>
            <Bell size={18} />
            {notifications.length > 0 && (
              <span style={{
                position: 'absolute', top: 6, right: 6,
                width: 7, height: 7, borderRadius: '50%',
                background: 'var(--accent)', border: '2px solid var(--bg-secondary)'
              }} />
            )}
          </button>
          
          {showNotifs && (
            <div style={{
              position: 'absolute', top: '120%', right: 0, width: 320,
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: '0.5rem', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
              zIndex: 100, overflow: 'hidden', animation: 'fade-in 0.2s ease-out'
            }}>
              <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600 }}>
                Notifications & Updates
              </div>
              <div style={{ maxHeight: 350, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No new notifications
                  </div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>{n.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{n.message}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        {n.date || 'Today'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.85rem', fontWeight: 700, color: '#fff', cursor: 'pointer'
        }}>
          {user?.name?.[0]?.toUpperCase() || 'S'}
        </div>
      </div>

      {showFeedback && (
        <div 
          onClick={() => setShowFeedback(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(5px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div 
            className="card" 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '100%', maxWidth: 450, padding: '2rem', 
              animation: 'fade-in 0.2s ease-out',
              maxHeight: '90vh', overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Give Feedback</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowFeedback(false)} style={{ padding: '0.2rem' }}>
                <X size={18} />
              </button>
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Type</label>
              <select 
                className="input-field" 
                value={feedbackType} 
                onChange={e => setFeedbackType(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value="compliment">Compliment / Praise</option>
                <option value="problem">Report a Problem</option>
                <option value="suggestion">Feature Suggestion</option>
              </select>
            </div>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Message</label>
              <textarea 
                className="input-field" 
                rows="4"
                placeholder="Tell us what you think or what went wrong..."
                value={feedbackMsg}
                onChange={e => setFeedbackMsg(e.target.value)}
                style={{ width: '100%', resize: 'vertical' }}
              />
            </div>
            
            <button 
              className="btn btn-primary" 
              style={{ width: '100%', justifyContent: 'center' }} 
              onClick={handleFeedbackSubmit}
              disabled={!feedbackMsg.trim() || submittingFeedback}
            >
              {submittingFeedback ? 'Submitting...' : <><Send size={16} /> Submit Feedback</>}
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
