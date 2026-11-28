import { useState, useRef, useEffect } from 'react'
import { useApp } from '../App'
import { askJEETutor, canQuery, PLANS } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import MathRenderer from '../components/MathRenderer'
import toast from 'react-hot-toast'
import { Send, RefreshCw, BookOpen, Copy, ThumbsUp, Lock } from 'lucide-react'

const EXAM_SUGGESTED_PROMPTS = {
  jee_main: [
    "Explain Rotational Motion & Moment of Inertia with shortcuts",
    "How to solve Electrostatics Gauss's Law problems in 60 seconds?",
    "High-yield Chemistry coordination compounds rules",
    "Explain Integration by Parts with previous year tricks",
    "How to master Organic Chemistry reaction conversions?"
  ],
  jee_adv: [
    "Explain Rotational Dynamics with variable axis rotation",
    "Derive LC oscillations with damping & phase diagrams",
    "Complex Numbers geometry in Olympiad/Advanced level",
    "Stereoisomerism & optical activity in coordination complexes",
    "Thermodynamics cyclic processes with P-V entropy charts"
  ]
}

export default function AITutor() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesContainerRef = useRef(null)

  const chatStorageKey = `jg_chat_${selectedExam || 'jee_main'}`
  const SUGGESTED = EXAM_SUGGESTED_PROMPTS[selectedExam] || EXAM_SUGGESTED_PROMPTS.jee_main

  const getWelcomeMessage = () => ({
    role: 'ai',
    content: `👋 **Namaste! I'm your AI Mentor specialized in ${examConfig?.name || 'JEE Main'}.**

I am calibrated for the **${examConfig?.name}** syllabus & exam patterns:

- 🧪 **Explain** complex theories, formulas & concepts step-by-step
- 📊 **Solve** numericals and provide clear derivations
- 🎯 **Target** high-yield chapters and predictable question formats
- 💡 **Boost** your speed and test-taking strategy

**Try asking:** *"Explain ${selectedExam === 'neet' ? 'Photosynthesis and Calvin cycle' : selectedExam === 'nda' ? 'Speed shortcuts for Trigonometry' : "Newton's laws with derivations"}"* or *"How to score top percentile in ${examConfig?.shortName}?"*`
  })

  // Load per-exam chat history
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(chatStorageKey) || 'null')
      if (saved && saved.length > 0) {
        setMessages(saved)
      } else {
        setMessages([getWelcomeMessage()])
      }
    } catch {
      setMessages([getWelcomeMessage()])
    }
  }, [selectedExam, chatStorageKey])

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: 'smooth'
      })
    }
  }, [messages])

  // Automatically execute pending doubt queries (e.g. from Mistake Notebook "Explain My Trap")
  useEffect(() => {
    const pending = sessionStorage.getItem('jg_pending_tutor_query')
    if (pending && messages.length > 0 && !loading) {
      sessionStorage.removeItem('jg_pending_tutor_query')
      send(pending)
    }
  }, [messages.length])

  const clearChat = () => {
    const welcome = [getWelcomeMessage()]
    setMessages(welcome)
    localStorage.setItem(chatStorageKey, JSON.stringify(welcome))
    toast.success('Chat cleared for ' + (examConfig?.shortName || 'active exam'))
  }

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg) return

    if (!canQuery(plan)) {
      toast.error('Daily limit reached! Upgrade to Pro for unlimited queries.')
      navigate('settings')
      return
    }

    setInput('')
    const updatedMessages = [...messages, { role: 'user', content: msg }]
    setMessages(updatedMessages)
    setLoading(true)
    try {
      const history = updatedMessages.map(m => ({ role: m.role, content: m.content }))
      const reply = await askJEETutor(msg, history, selectedExam)
      const finalMessages = [...updatedMessages, { role: 'ai', content: reply }]
      setMessages(finalMessages)
      localStorage.setItem(chatStorageKey, JSON.stringify(finalMessages))
    } catch (err) {
      const errMsg = err.message === 'OWNER_KEY_MISSING'
        ? '⚙️ AI is being set up. Please check back shortly.'
        : `⚠️ Error: ${err.message}`
      const finalMessages = [...updatedMessages, { role: 'ai', content: errMsg }]
      setMessages(finalMessages)
      localStorage.setItem(chatStorageKey, JSON.stringify(finalMessages))
      toast.error('AI error. Please try again.')
    } finally { setLoading(false) }
  }

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 65px)', position: 'relative', width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img 
            src="/logo.png" 
            alt="AI Mentor" 
            style={{ 
              width: 36, height: 36, borderRadius: 10, 
              objectFit: 'cover', flexShrink: 0,
              boxShadow: '0 0 12px rgba(6,182,212,0.4)',
              border: '1px solid rgba(6,182,212,0.3)'
            }} 
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{examConfig?.name} AI Mentor</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
              Online — Calibrated for {examConfig?.name}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {plan !== 'free' || user?.isAdmin ? (
            <div className="topbar-hide-mobile" style={{ fontSize: '0.75rem', color: '#10b981', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', padding: '0.25rem 0.65rem', borderRadius: 999, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span>⭐</span> Pro Member (Full Depth)
            </div>
          ) : (
            <div className="topbar-hide-mobile" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.25rem 0.65rem', borderRadius: 999 }}>
              Free: {Math.max(0, PLANS.free.queriesPerDay - (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('jg_usage') || '{}').count || 0 : 0))} left
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={clearChat} title="Clear conversation for this exam" style={{ padding: '0.4rem 0.6rem' }}><RefreshCw size={14} /> Clear</button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0, maxWidth: '100%', width: '100%', boxSizing: 'border-box' }}
      >
        <QueryLimitBanner />
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            {msg.role === 'ai' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <img 
                  src="/logo.png" 
                  alt="AI Mentor" 
                  style={{ 
                    width: 20, height: 20, borderRadius: '50%', 
                    objectFit: 'cover', flexShrink: 0,
                    boxShadow: '0 0 8px rgba(6,182,212,0.3)',
                    border: '1px solid rgba(6,182,212,0.25)'
                  }} 
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{examConfig?.shortName || 'AI'} Mentor</span>
                {plan !== 'free' || user?.isAdmin ? (
                  <span style={{ fontSize: '0.65rem', color: '#10b981', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', padding: '1px 6px', borderRadius: 999, fontWeight: 700 }}>
                    ✨ PRO MASTER
                  </span>
                ) : (
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '1px 6px', borderRadius: 999, fontWeight: 600 }}>
                    Free Preview
                  </span>
                )}
              </div>
            )}
            <div className={`chat-bubble ${msg.role}`} style={{ maxWidth: '92%', wordBreak: 'break-word' }}>
              <MathRenderer content={msg.content} />
              {msg.role === 'ai' && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', opacity: 0.7, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied!') }}><Copy size={11} /> Copy</button>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={() => toast.success('Glad it helped! 🎯')}><ThumbsUp size={11} /> Helpful</button>
                </div>
              )}
              {msg.role === 'ai' && plan === 'free' && !user?.isAdmin && (
                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  background: 'linear-gradient(135deg, rgba(13,148,136,0.12), rgba(99,102,241,0.12))',
                  border: '1px solid rgba(13,148,136,0.3)',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span style={{ fontWeight: 700, color: 'var(--accent)' }}>🔒 Free Tier Answer (Concise Preview)</span>
                    <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>Pro members unlock complete multi-step derivations, advanced JEE traps & time-saving shortcuts.</span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate('settings')}
                    style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem', flexShrink: 0 }}
                  >
                    <Lock size={12} /> Unlock Pro — ₹199/mo
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img 
              src="/logo.png" 
              alt="AI Mentor" 
              style={{ 
                width: 22, height: 22, borderRadius: '50%', 
                objectFit: 'cover', flexShrink: 0,
                boxShadow: '0 0 8px rgba(6,182,212,0.3)',
                border: '1px solid rgba(6,182,212,0.25)'
              }} 
            />
            <div style={{ display: 'flex', gap: '5px', padding: '0.75rem 1rem', background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border)' }}>
              {[0,1,2].map(j => <div key={j} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: `pulse-glow 1s ease-in-out ${j*0.15}s infinite` }} />)}
            </div>
          </div>
        )}
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div style={{ padding: '0 1rem 0.5rem', display: 'flex', gap: '0.4rem', overflowX: 'auto', WebkitOverflowScrolling: 'touch', whiteSpace: 'nowrap', flexShrink: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
          {SUGGESTED.map((s, i) => (
            <button key={i} className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', flexShrink: 0, whiteSpace: 'nowrap' }} onClick={() => send(s)}>
              <BookOpen size={12} /> {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)', flexShrink: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        {!canQuery(plan) ? (
          <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius)' }}>
            <Lock size={18} style={{ color: 'var(--danger)', marginBottom: '0.4rem' }} />
            <div style={{ fontSize: '0.88rem', color: 'var(--danger)', fontWeight: 600, marginBottom: '0.6rem' }}>Daily limit reached. Upgrade for unlimited AI access.</div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('settings')}>Upgrade to Pro — ₹199/month</button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end' }}>
            <textarea className="input" placeholder="Ask doubt (Enter to send)…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} rows={2} style={{ resize: 'none', flex: 1, minHeight: 48, maxHeight: 110, fontSize: '0.9rem' }} />
            <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()} style={{ height: 48, minWidth: 48, justifyContent: 'center' }} aria-label="Send Doubt"><Send size={18} /></button>
          </div>
        )}
        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.35rem', textAlign: 'center' }}>
          JEE Genius AI may make mistakes. Verify critical answers with NCERT.
        </div>
      </div>
    </div>
  )
}
