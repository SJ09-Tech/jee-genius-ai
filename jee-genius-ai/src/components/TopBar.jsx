import { useApp } from '../App'
import { Menu, Bell, Search, Zap, X, MessageSquare, Send } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const token = () => localStorage.getItem('sjtech_token') || ''

export default function TopBar({ onMenuClick }) {
  const { page, user } = useApp()
  const [notifications, setNotifications] = useState([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedbackType, setFeedbackType] = useState('compliment')
  const [feedbackMsg, setFeedbackMsg] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  
  const notifRef = useRef(null)

  useEffect(() => {
    fetchNotifications()
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifs(false)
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
      if (res.ok) setNotifications(await res.json())
    } catch (e) { /* silent */ }
  }

  const handleFeedbackSubmit = async () => {
    if (!feedbackMsg.trim()) return
    setSubmittingFeedback(true)
    try {
      const res = await fetch(`${API}/api/system/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ type: feedbackType, message: feedbackMsg })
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
    news: 'NTA News & Updates',
    settings: 'Settings',
  }

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(15,15,26,0.85)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border)',
      padding: '0.85rem 1.5rem',
      display: 'flex', alignItems: 'center', gap: '1rem'
    }}>
      <button className="hamburger" onClick={onMenuClick} style={{ display: 'flex' }}>
        <Menu size={22} />
      </button>

      <div style={{ flex: 1 }}>
        <h1 style={{ fontFamily: 'Space Grotesk', fontSize: '1.1rem', fontWeight: 700 }}>
          {titles[page] || 'JEE Genius AI'}
        </h1>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          JEE Mains & Advanced Preparation
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {user?.plan === 'Free Plan' && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
            padding: '0.3rem 0.75rem', borderRadius: '999px',
            fontSize: '0.75rem', color: 'var(--warning)', fontWeight: 600
          }}>
            <Zap size={12} />
            Free Plan
          </div>
        )}
        <button className="btn btn-secondary btn-sm" onClick={() => setShowFeedback(true)} style={{ marginRight: '0.5rem' }}>
          <MessageSquare size={14} /> Give Feedback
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
                        {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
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
