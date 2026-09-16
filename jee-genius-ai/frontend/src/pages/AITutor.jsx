import { useState, useRef, useEffect } from 'react'
import { useApp } from '../App'
import { askJEETutor, canQuery, PLANS } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import ReactMarkdown from 'react-markdown'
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
  const bottomRef = useRef(null)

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

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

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
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 65px)' }}>
      {/* Header */}
      <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
            {examConfig?.icon || '🧠'}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{examConfig?.name} AI Mentor</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
              Online — Calibrated for {examConfig?.name}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {plan === 'free' && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.3rem 0.75rem', borderRadius: 999 }}>
              Free: {Math.max(0, PLANS.free.queriesPerDay - (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('jg_usage') || '{}').count || 0 : 0))} queries left today
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={clearChat} title="Clear conversation for this exam"><RefreshCw size={14} /> Clear</button>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <QueryLimitBanner />
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            {msg.role === 'ai' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem' }}>⚡</div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{examConfig?.shortName || 'AI'} Mentor</span>
              </div>
            )}
            <div className={`chat-bubble ${msg.role}`} style={{ maxWidth: '85%' }}>
              <ReactMarkdown components={{
                code: ({ children }) => <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(6,182,212,0.1)', color: '#06b6d4', padding: '2px 6px', borderRadius: 4, fontSize: '0.88em' }}>{children}</code>,
                strong: ({ children }) => <strong style={{ color: msg.role === 'user' ? '#fff' : 'var(--text-primary)' }}>{children}</strong>,
                h3: ({ children }) => <h3 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', margin: '0.75rem 0 0.4rem', fontSize: '1rem' }}>{children}</h3>,
                ul: ({ children }) => <ul style={{ paddingLeft: '1.2rem', margin: '0.5rem 0' }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: '0.3rem' }}>{children}</li>,
                p: ({ children }) => <p style={{ margin: '0.4rem 0' }}>{children}</p>,
              }}>{msg.content}</ReactMarkdown>
              {msg.role === 'ai' && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', opacity: 0.6 }}>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied!') }}><Copy size={11} /> Copy</button>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={() => toast.success('Glad it helped! 🎯')}><ThumbsUp size={11} /> Helpful</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg, #0d9488, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem' }}>⚡</div>
            <div style={{ display: 'flex', gap: '5px', padding: '0.75rem 1rem', background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border)' }}>
              {[0,1,2].map(j => <div key={j} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: `pulse-glow 1s ease-in-out ${j*0.15}s infinite` }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div style={{ padding: '0 1.5rem 0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {SUGGESTED.slice(0, 4).map((s, i) => (
            <button key={i} className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem' }} onClick={() => send(s)}>
              <BookOpen size={12} /> {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
        {!canQuery(plan) ? (
          <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius)' }}>
            <Lock size={18} style={{ color: 'var(--danger)', marginBottom: '0.4rem' }} />
            <div style={{ fontSize: '0.88rem', color: 'var(--danger)', fontWeight: 600, marginBottom: '0.6rem' }}>Daily limit reached. Upgrade for unlimited AI access.</div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('settings')}>Upgrade to Pro — ₹299/month</button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
            <textarea className="input" placeholder="Ask any JEE doubt… (Enter to send)" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} rows={2} style={{ resize: 'none', flex: 1, minHeight: 52, maxHeight: 120 }} />
            <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()} style={{ height: 52, minWidth: 52, justifyContent: 'center' }}><Send size={18} /></button>
          </div>
        )}
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.4rem', textAlign: 'center' }}>
          JEE Genius AI may make mistakes. Verify critical answers with NCERT.
        </div>
      </div>
    </div>
  )
}
