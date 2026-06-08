import { useState } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { Zap, Brain, BarChart3, FileText, GitBranch, ClipboardList, FlaskConical, Newspaper, ArrowRight, Star, Users, Target, TrendingUp, CheckCircle } from 'lucide-react'

const features = [
  { icon: '🧠', label: 'AI Tutor', desc: 'Ask any JEE topic — get instant, exam-focused explanations', color: '#6366f1', id: 'tutor' },
  { icon: '📊', label: 'PYQ Analyzer', desc: 'Analyse 10 years of JEE papers, identify patterns & predict next questions', color: '#10b981', id: 'pyq' },
  { icon: '📝', label: 'Mock Tests', desc: 'Timed JEE-style papers with instant AI evaluation & solutions', color: '#f59e0b', id: 'mock' },
  { icon: '🗺️', label: 'Mind Maps', desc: 'Visual mind maps for any chapter — generated in seconds', color: '#06b6d4', id: 'mindmap' },
  { icon: '⚗️', label: 'Formula Sheets', desc: 'Complete formula sheets for Physics, Chemistry & Maths — downloadable', color: '#8b5cf6', id: 'formulas' },
  { icon: '📌', label: 'Short Notes', desc: 'Crisp revision notes for every chapter with JEE tips', color: '#ef4444', id: 'notes' },
]

const stats = [
  { icon: <Users size={20} />, value: '10,000+', label: 'Students Preparing', color: '#6366f1' },
  { icon: <Target size={20} />, value: '95%', label: 'Topics Covered', color: '#10b981' },
  { icon: <TrendingUp size={20} />, value: '2x', label: 'Faster Preparation', color: '#f59e0b' },
  { icon: <Star size={20} />, value: '#1', label: 'AI JEE Platform', color: '#06b6d4' },
]

const plans = [
  {
    name: 'Free',
    price: '₹0',
    period: '',
    features: ['10 AI queries/day', 'Basic formula sheets', 'Limited PYQ analysis', '3 mock questions/day'],
    cta: 'Start Free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '₹199',
    period: '/month',
    features: ['Unlimited AI queries', 'Full formula sheets', 'Complete PYQ analysis', 'Unlimited mock tests', 'Mind map generator', 'PDF downloads with watermark', 'Live PYQ Practice', 'NTA news updates'],
    cta: 'Start Pro',
    featured: true,
  },
  {
    name: 'Annual',
    price: '₹1,999',
    period: '/year',
    features: ['Everything in Pro', 'Save ₹389/year', 'Priority AI responses', 'Exam day checklist', 'Rank predictor tool'],
    cta: 'Best Value',
    featured: false,
  },
]

export default function Landing() {
  const { login } = useApp()
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState('signup') // 'signup' | 'login'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleAuth = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) { toast.error('Fill all fields'); return }

    setLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/${authMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      
      if (!res.ok) throw new Error(data.error || 'Auth failed')
      
      localStorage.setItem('sjtech_token', data.token)
      login(data.user)
      toast.success(`Welcome to SJ Tech! 🚀`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* BG Orbs */}
      <div className="orb" style={{ width: 600, height: 600, background: '#6366f1', top: -200, left: -200 }} />
      <div className="orb" style={{ width: 400, height: 400, background: '#8b5cf6', top: 100, right: -100 }} />
      <div className="orb" style={{ width: 300, height: 300, background: '#06b6d4', bottom: 200, left: '40%' }} />

      {/* Navbar */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        padding: '0.85rem 2rem',
        display: 'flex', alignItems: 'center',
        background: 'rgba(10,10,15,0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem', boxShadow: '0 4px 15px rgba(99,102,241,0.4)'
          }}>⚡</div>
          <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1.1rem' }}>JEE Genius AI</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <a href="#features" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Features</a>
          <a href="#pricing" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Pricing</a>
          <button className="btn btn-secondary btn-sm" onClick={() => { setShowAuth(true); setAuthMode('login') }}>Log in</button>
          <button className="btn btn-primary btn-sm" onClick={() => { setShowAuth(true); setAuthMode('signup') }}>Get Started →</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="landing-hero" style={{ paddingTop: '4rem', paddingBottom: '2rem' }}>
        <div className="hero-badge">
          <Zap size={14} /> India's Most Intelligent JEE AI — Built by SJ Tech
        </div>
        <h1 className="hero-title">
          Your AI Guru for<br />
          <span className="gradient-text">JEE Rank 1</span>
        </h1>
        <p className="hero-subtitle">
          Stop studying blindly. JEE Genius AI analyzes 10 years of papers, explains every concept,
          predicts questions, and creates personalized study tools — all in one place.
        </p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => { setShowAuth(true); setAuthMode('signup') }}
            style={{ animation: 'pulse-glow 2s infinite' }}
          >
            <Zap size={18} /> Start Free — No Credit Card
          </button>
          <button className="btn btn-secondary btn-lg" onClick={() => { setShowAuth(true); setAuthMode('login') }}>
            Log In →
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginTop: '4rem', maxWidth: 700, width: '100%' }}>
          {stats.map((s, i) => (
            <div key={i} style={{ textAlign: 'center' }} className="fade-in">
              <div style={{ color: s.color, marginBottom: '0.3rem', display: 'flex', justifyContent: 'center' }}>{s.icon}</div>
              <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 800 }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ padding: '4rem 2rem', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 className="section-title">Everything You Need to <span className="gradient-text">Crack JEE</span></h2>
          <p className="section-subtitle">10 powerful AI tools, one platform. Built for serious JEE aspirants.</p>
        </div>
        <div className="feature-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card fade-in">
              <div className="feature-icon" style={{ background: `${f.color}20`, border: `1px solid ${f.color}40` }}>
                {f.icon}
              </div>
              <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 700, marginBottom: '0.5rem' }}>{f.label}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why section */}
      <section style={{ padding: '4rem 2rem', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', alignItems: 'center' }}>
          <div>
            <h2 className="section-title">Why students <span className="gradient-text-gold">get addicted</span> to JEE Genius AI</h2>
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                'Ask any doubt at 3 AM — AI never sleeps',
                'PYQ patterns reveal what NTA loves to ask',
                'Auto-generated formula sheets save hours',
                'Visual mind maps make complex topics simple',
                'Mock tests with AI explanations improve weak areas',
                'Download branded notes to study offline',
              ].map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <CheckCircle size={18} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 2 }} />
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', padding: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Student asking AI Tutor...</div>
            <div className="chat-bubble user" style={{ marginBottom: '1rem' }}>
              Explain Newton's law of cooling and its JEE application 🔥
            </div>
            <div className="chat-bubble ai">
              <strong>Newton's Law of Cooling</strong><br /><br />
              The rate of heat loss is proportional to the temperature difference:<br />
              <code style={{ fontFamily: 'JetBrains Mono', color: '#06b6d4', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: 4 }}>dT/dt = -k(T - T₀)</code><br /><br />
              In JEE, this appears in <strong>2-3 questions per year</strong> typically as numerical type...
              <br /><br /><span style={{ color: 'var(--warning)' }}>JEE Tip: Always integrate this equation — direct formula gives wrong answer!</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" style={{ padding: '4rem 2rem', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 className="section-title">Simple, <span className="gradient-text">Affordable</span> Pricing</h2>
          <p className="section-subtitle">Less than the cost of one coaching class. Cancel anytime.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
          {plans.map((plan, i) => (
            <div key={i} className={`pricing-card ${plan.featured ? 'featured' : ''}`}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{plan.name}</div>
              <div style={{ marginBottom: '1.5rem' }}>
                <span className="price-amount">{plan.price}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{plan.period}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem', textAlign: 'left' }}>
                {plan.features.map((f, j) => (
                  <div key={j} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', alignItems: 'flex-start' }}>
                    <CheckCircle size={14} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 2 }} />
                    {f}
                  </div>
                ))}
              </div>
              <button
                className={`btn ${plan.featured ? 'btn-primary' : 'btn-secondary'} btn-lg`}
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => { setShowAuth(true); setAuthMode('signup') }}
              >
                {plan.cta} <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '4rem 2rem', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(139,92,246,0.1))', borderTop: '1px solid var(--border)' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>
          Ready to make <span className="gradient-text">AIR 1</span> your goal?
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.1rem' }}>
          Join thousands of JEE aspirants already using AI to study smarter.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => { setShowAuth(true); setAuthMode('signup') }} style={{ animation: 'pulse-glow 2s infinite' }}>
          <Zap size={18} /> Start Your JEE Journey Free
        </button>
      </section>

      {/* Footer */}
      <footer style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', borderTop: '1px solid var(--border)' }}>
        <p>© {new Date().getFullYear()} JEE Genius AI. All rights reserved. | Built by SJ Tech</p>
        <p style={{ marginTop: '0.5rem' }}>
          Content is AI-generated for educational purposes only. Always verify with official NTA resources.
        </p>
      </footer>

      {/* Auth Modal */}
      {showAuth && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}
          onClick={(e) => e.target === e.currentTarget && setShowAuth(false)}
        >
          <div className="card" style={{ width: '100%', maxWidth: 440, padding: '2.5rem', animation: 'fadeInUp 0.3s ease' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚡</div>
              <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 700 }}>
                {authMode === 'signup' ? 'Start Your JEE Journey' : 'Welcome Back!'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.4rem' }}>
                JEE Genius AI — Mains & Advanced
              </p>
            </div>

            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {authMode === 'signup' && (
                <input
                  className="input"
                  placeholder="Your Name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              )}
              <input
                className="input"
                type="email"
                placeholder="Email Address"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />



              <button type="submit" className="btn btn-primary btn-lg" style={{ justifyContent: 'center', marginTop: '0.5rem' }} disabled={loading}>
                {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Processing...</> : (authMode === 'signup' ? 'Create Free Account →' : 'Log In →')}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {authMode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
              <button
                onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}
                style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
              >
                {authMode === 'signup' ? 'Log In' : 'Sign Up Free'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
