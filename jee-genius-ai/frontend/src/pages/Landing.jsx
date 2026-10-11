import { useState } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { Zap, Brain, BarChart3, FileText, GitBranch, ClipboardList, FlaskConical, Newspaper, ArrowRight, Star, Users, Target, TrendingUp, CheckCircle, Eye, EyeOff, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react'
import { API_BASE_URL } from '../utils/apiConfig'
import LegalModal from './LegalModal'

const features = [
  { icon: '🧠', label: 'AI Tutor', desc: 'Ask any JEE topic — get instant, exam-focused explanations', color: '#0d9488', id: 'tutor' },
  { icon: '📊', label: 'PYQ Analyzer', desc: 'Analyse 10 years of JEE papers, identify patterns & predict next questions', color: '#10b981', id: 'pyq' },
  { icon: '📝', label: 'Mock Tests', desc: 'Timed JEE-style papers with instant AI evaluation & solutions', color: '#f59e0b', id: 'mock' },
  { icon: '🗺️', label: 'Mind Maps', desc: 'Visual mind maps for any chapter — generated in seconds', color: '#06b6d4', id: 'mindmap' },
  { icon: '⚗️', label: 'Formula Sheets', desc: 'Complete formula sheets for Physics, Chemistry & Maths — downloadable', color: '#06b6d4', id: 'formulas' },
  { icon: '📌', label: 'Short Notes', desc: 'Crisp revision notes for every chapter with JEE tips', color: '#ef4444', id: 'notes' },
]

const stats = [
  { icon: <Users size={20} />, value: '10,000+', label: 'Students Preparing', color: '#0d9488' },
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
  const { login, isLoggedIn, navigate } = useApp()
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState('signup') // 'signup' | 'login' | 'forgot' | 'reset'
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', newPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [resetSuccess, setResetSuccess] = useState('')
  const [parentalConsent, setParentalConsent] = useState(false)
  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' })

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthError('')
    setResetSuccess('')

    const apiBase = API_BASE_URL
    const cleanEmail = form.email.trim().toLowerCase()

    if (authMode === 'forgot') {
      if (!cleanEmail) { setAuthError('Please enter your registered email'); return }
      setLoading(true)
      try {
        const res = await fetch(`${apiBase}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || data.error || 'Failed to verify email address')
        setResetSuccess('Account verified! Enter your new password below.')
        if (data.resetToken) {
          setForm(prev => ({ ...prev, resetToken: data.resetToken }))
        }
        setAuthMode('reset')
      } catch (err) {
        setAuthError(err.message)
      } finally {
        setLoading(false)
      }
      return
    }

    if (authMode === 'reset') {
      if (!form.newPassword || form.newPassword.length < 6) {
        setAuthError('New password must be at least 6 characters')
        return
      }
      setLoading(true)
      try {
        const res = await fetch(`${apiBase}/api/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            email: cleanEmail, 
            new_password: form.newPassword,
            resetToken: form.resetToken || ''
          })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || data.error || 'Failed to update password')
        toast.success('Password updated successfully! Please log in.')
        setAuthMode('login')
        setForm(prev => ({ ...prev, password: '', newPassword: '', resetToken: '' }))
      } catch (err) {
        setAuthError(err.message)
      } finally {
        setLoading(false)
      }
      return
    }

    // Normal Login or Signup
    if (!cleanEmail) { setAuthError('Please enter your email address'); return }
    if (!form.password) { setAuthError('Please enter your password'); return }

    if (authMode === 'signup') {
      if (!form.name.trim()) { setAuthError('Please enter your full name'); return }
      if (form.name.trim().length < 2) { setAuthError('Name must be at least 2 characters'); return }
      if (form.password.length < 6) { setAuthError('Password must be at least 6 characters'); return }
      if (form.password !== form.confirmPassword) { setAuthError('Passwords do not match'); return }
      if (!parentalConsent) { setAuthError('Please confirm parental/guardian consent before creating an account.'); return }
    }

    setLoading(true)
    try {
      const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login'
      const payload = authMode === 'signup'
        ? { name: form.name.trim(), email: cleanEmail, password: form.password, parentalConsent: true }
        : { email: cleanEmail, password: form.password }

      const res = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      
      if (!res.ok) {
        const msg = data.detail || data.error || data.message || 'Authentication failed'
        throw new Error(msg)
      }
      
      localStorage.setItem('sjtech_token', data.token)
      login(data.user)
      toast.success(authMode === 'signup' ? '🚀 Account created! Welcome to JEE Genius AI' : '⚡ Welcome back!')
      setShowAuth(false)
    } catch (err) {
      setAuthError(err.message)
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* BG Orbs */}
      <div className="orb" style={{ width: 600, height: 600, background: '#0d9488', top: -200, left: -200 }} />
      <div className="orb" style={{ width: 400, height: 400, background: '#06b6d4', top: 100, right: -100 }} />
      <div className="orb" style={{ width: 300, height: 300, background: '#14b8a6', bottom: 200, left: '40%' }} />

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
          <img 
            src="/logo.png" 
            alt="JEE Genius AI" 
            style={{ 
              width: 38, height: 38, borderRadius: 10, 
              objectFit: 'cover',
              boxShadow: '0 0 15px rgba(6,182,212,0.4)',
              border: '1px solid rgba(6,182,212,0.3)'
            }} 
          />
          <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1.15rem', letterSpacing: '-0.02em' }}>JEE Genius AI</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <a href="#features" className="btn btn-ghost landing-nav-links" style={{ fontSize: '0.85rem' }}>Features</a>
          <a href="#pricing" className="btn btn-ghost landing-nav-links" style={{ fontSize: '0.85rem' }}>Pricing</a>
          {isLoggedIn ? (
            <button className="btn btn-primary btn-sm" onClick={() => navigate('dashboard')}>
              Go to Dashboard →
            </button>
          ) : (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => { setShowAuth(true); setAuthMode('login') }}>Log in</button>
              <button className="btn btn-primary btn-sm" onClick={() => { setShowAuth(true); setAuthMode('signup') }}>Get Started →</button>
            </>
          )}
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
          {isLoggedIn ? (
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate('dashboard')}
              style={{ animation: 'pulse-glow 2s infinite', gap: '0.5rem' }}
            >
              <Zap size={18} /> Open My Dashboard →
            </button>
          ) : (
            <>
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
            </>
          )}
        </div>

        {/* Stats */}
        <div className="landing-stats-grid">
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
        <div className="landing-why-grid">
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
        <div className="landing-pricing-grid">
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
      <section style={{ padding: '4rem 2rem', textAlign: 'center', background: 'linear-gradient(135deg, rgba(13,148,136,0.1), rgba(6,182,212,0.1))', borderTop: '1px solid var(--border)' }}>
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
      <footer style={{ padding: '2.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
          <img 
            src="/logo.png" 
            alt="JEE Genius AI" 
            style={{ 
              width: 28, height: 28, borderRadius: 8, 
              objectFit: 'cover',
              boxShadow: '0 0 10px rgba(6,182,212,0.3)',
              border: '1px solid rgba(6,182,212,0.3)'
            }} 
          />
          <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>JEE Genius AI</span>
        </div>

        {/* Legal & Policy Quick Navigation */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem', flexWrap: 'wrap', margin: '0.75rem 0', fontSize: '0.82rem' }}>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'privacy' })} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', font: 'inherit' }}>Privacy Policy</button>
          <span>·</span>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'terms' })} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', font: 'inherit' }}>Terms of Service</button>
          <span>·</span>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'refund' })} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', font: 'inherit' }}>Refund &amp; Cancellation</button>
          <span>·</span>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'disclaimer' })} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', font: 'inherit' }}>Disclaimers</button>
        </div>

        {/* Prominent Legal Disclaimer Banner */}
        <div style={{
          maxWidth: 720, margin: '1rem auto 0.75rem', padding: '0.75rem 1rem',
          background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)',
          borderRadius: 10, fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.55
        }}>
          ⚠️ <strong>Guidance Only — No Guaranteed Results:</strong> JEE Genius AI is an independent AI-powered study aid. We do not guarantee admission to any IIT, NIT, or university, nor do we guarantee any specific rank, marks, or percentile in JEE Main or Advanced. Not affiliated with, endorsed by, or sponsored by NTA, IIT JAB, or NCERT.
        </div>

        <p style={{ marginTop: '0.75rem' }}>© {new Date().getFullYear()} JEE Genius AI. All rights reserved. | Built by SJ Tech</p>
      </footer>

      {/* Auth Modal */}
      {showAuth && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
          onClick={(e) => e.target === e.currentTarget && setShowAuth(false)}
        >
          <div className="card" style={{
            width: '100%', maxWidth: 460, padding: '2.5rem',
            animation: 'fadeInUp 0.3s ease',
            boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
          }}>
            {/* Logo */}
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
              <img 
                src="/logo.png" 
                alt="JEE Genius AI" 
                style={{ 
                  width: 56, height: 56, borderRadius: 14, 
                  objectFit: 'cover', margin: '0 auto 0.75rem',
                  boxShadow: '0 0 20px rgba(6,182,212,0.4)',
                  border: '1px solid rgba(6,182,212,0.3)',
                  display: 'block'
                }} 
              />
              <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>
                JEE Genius AI
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '0.3rem' }}>
                India's smartest JEE preparation platform
              </p>
            </div>

            {/* Tab Switcher (Sign In vs Sign Up) */}
            {authMode !== 'forgot' && authMode !== 'reset' && (
              <div style={{
                display: 'flex',
                background: 'var(--bg-secondary)',
                borderRadius: 12,
                padding: 4,
                marginBottom: '1.5rem',
                border: '1px solid var(--border)',
              }}>
                {[
                  { id: 'signup', label: '🚀 Create Account' },
                  { id: 'login', label: '🔑 Sign In' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { setAuthMode(tab.id); setAuthError(''); setResetSuccess('') }}
                    style={{
                      flex: 1,
                      padding: '0.65rem 0',
                      borderRadius: 9,
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'Space Grotesk',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      transition: 'all 0.2s ease',
                      background: authMode === tab.id
                        ? 'linear-gradient(135deg, #0d9488, #06b6d4)'
                        : 'transparent',
                      color: authMode === tab.id ? '#fff' : 'var(--text-muted)',
                      boxShadow: authMode === tab.id ? '0 4px 12px rgba(13,148,136,0.35)' : 'none',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Error & Success Alerts */}
            {authError && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 8, padding: '0.65rem 0.85rem', marginBottom: '1rem',
                color: '#fca5a5', fontSize: '0.82rem', fontWeight: 500
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0, color: '#ef4444' }} />
                <span>{authError}</span>
              </div>
            )}

            {resetSuccess && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: 8, padding: '0.65rem 0.85rem', marginBottom: '1rem',
                color: '#6ee7b7', fontSize: '0.82rem', fontWeight: 500
              }}>
                <CheckCircle size={16} style={{ flexShrink: 0, color: '#10b981' }} />
                <span>{resetSuccess}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {authMode === 'signup' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <UserIcon size={13} /> Full Name
                  </label>
                  <input
                    className="input"
                    placeholder="e.g. Arjun Sharma"
                    value={form.name}
                    onChange={e => { setForm({ ...form, name: e.target.value }); setAuthError('') }}
                    required
                  />
                </div>
              )}

              {authMode !== 'reset' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Mail size={13} /> Email Address
                  </label>
                  <input
                    className="input"
                    type="email"
                    placeholder="student@example.com"
                    value={form.email}
                    onChange={e => { setForm({ ...form, email: e.target.value }); setAuthError('') }}
                    required
                  />
                </div>
              )}

              {/* Password for Login / Signup */}
              {(authMode === 'signup' || authMode === 'login') && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Lock size={13} /> Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="input"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                      value={form.password}
                      onChange={e => { setForm({ ...form, password: e.target.value }); setAuthError('') }}
                      style={{ paddingRight: '2.5rem' }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex'
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Confirm Password on Signup */}
              {authMode === 'signup' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Lock size={13} /> Confirm Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="input"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Repeat your password"
                      value={form.confirmPassword}
                      onChange={e => { setForm({ ...form, confirmPassword: e.target.value }); setAuthError('') }}
                      style={{ paddingRight: '2.5rem' }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex'
                      }}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              {/* New Password input for Reset Mode */}
              {authMode === 'reset' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Lock size={13} /> Set New Password
                  </label>
                  <input
                    className="input"
                    type="password"
                    placeholder="At least 6 characters"
                    value={form.newPassword}
                    onChange={e => { setForm({ ...form, newPassword: e.target.value }); setAuthError('') }}
                    required
                  />
                </div>
              )}

              {authMode === 'login' && (
                <div style={{ textAlign: 'right', marginTop: '-0.3rem' }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('forgot'); setAuthError(''); setResetSuccess('') }}
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {authMode === 'forgot' && (
                <div style={{ textAlign: 'left', marginTop: '-0.3rem' }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); setResetSuccess('') }}
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    ← Back to Sign In
                  </button>
                </div>
              )}

              {authMode === 'signup' && (
                <label style={{
                  display: 'flex', alignItems: 'flex-start', gap: '0.6rem',
                  fontSize: '0.76rem', color: 'var(--text-secondary)',
                  cursor: 'pointer', lineHeight: 1.45, margin: '0.6rem 0 0.4rem',
                  padding: '0.5rem', background: 'rgba(255,255,255,0.02)',
                  borderRadius: 8, border: '1px solid var(--border)'
                }}>
                  <input
                    type="checkbox"
                    checked={parentalConsent}
                    onChange={e => setParentalConsent(e.target.checked)}
                    style={{ marginTop: 2, accentColor: 'var(--accent)', cursor: 'pointer' }}
                  />
                  <span>
                    I confirm that I am 18 years or older, or I have obtained consent from my parent/legal guardian to use JEE Genius AI and accepted the{' '}
                    <button type="button" onClick={() => setLegalModal({ open: true, tab: 'terms' })} style={{ color: 'var(--accent)', background: 'none', border: 'none', padding: 0, textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Terms of Service</button>
                    {' '}&amp;{' '}
                    <button type="button" onClick={() => setLegalModal({ open: true, tab: 'privacy' })} style={{ color: 'var(--accent)', background: 'none', border: 'none', padding: 0, textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Privacy Policy</button>.
                  </span>
                </label>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ justifyContent: 'center', marginTop: '0.5rem' }}
                disabled={loading}
              >
                {loading ? (
                  <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Verifying...</>
                ) : (
                  authMode === 'signup' ? '🚀 Create Free Student Account' :
                  authMode === 'login' ? '🔑 Sign In to Dashboard' :
                  authMode === 'forgot' ? 'Verify Account Email' :
                  'Save New Password'
                )}
              </button>
            </form>

            {/* Footer hint */}
            <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {authMode === 'signup' && (
                <>Already have an account? <button onClick={() => { setAuthMode('login'); setAuthError(''); setResetSuccess('') }} style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>Sign In</button></>
              )}
              {authMode === 'login' && (
                <>New to JEE Genius? <button onClick={() => { setAuthMode('signup'); setAuthError(''); setResetSuccess('') }} style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>Create free account →</button></>
              )}
            </p>

            {authMode === 'signup' && (
              <p style={{ textAlign: 'center', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                🔒 100% Free · No credit card required · Instant access
              </p>
            )}
          </div>
        </div>
      )}

      {/* Reusable Legal & Compliance Modal */}
      {legalModal.open && (
        <LegalModal
          initialTab={legalModal.tab}
          onClose={() => setLegalModal({ open: false, tab: 'privacy' })}
        />
      )}
    </div>
  )
}
