import { Lock, Zap, CheckCircle, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react'
import { useApp } from '../App'

export default function PremiumGate({ featureName, description, children }) {
  const { user, navigate, examConfig } = useApp()
  // Admin and paid users get full access
  const isPremium = user?.plan === 'pro' || user?.plan === 'annual' || user?.isAdmin

  if (isPremium) {
    return <>{children}</>
  }

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '75vh', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      
      {/* Blurred background preview */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, filter: 'blur(12px) opacity(0.2)', pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ padding: '2rem' }}>
          {children}
        </div>
      </div>

      {/* High-Converting Paywall Overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(circle at center, rgba(15, 15, 26, 0.95) 0%, rgba(10, 10, 15, 0.99) 100%)',
        padding: '2.5rem 1.5rem', textAlign: 'center', zIndex: 10,
        overflowY: 'auto'
      }}>
        
        {/* Social Proof Badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
          padding: '0.35rem 0.85rem', borderRadius: 999,
          background: 'rgba(6, 182, 212, 0.12)', border: '1px solid rgba(6, 182, 212, 0.3)',
          fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)',
          marginBottom: '1.25rem', letterSpacing: '0.02em'
        }}>
          <Sparkles size={14} /> Join 2,400+ Serious Aspirants Cracking {examConfig?.shortName || 'JEE'}
        </div>

        <div style={{
          width: 60, height: 60, borderRadius: 20,
          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(139, 92, 246, 0.2))',
          border: '1px solid rgba(6, 182, 212, 0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '1rem', boxShadow: '0 0 35px rgba(6, 182, 212, 0.25)'
        }}>
          <Lock size={28} style={{ color: 'var(--accent)' }} />
        </div>

        <h2 style={{ fontSize: '1.9rem', fontWeight: 800, fontFamily: 'Space Grotesk', marginBottom: '0.6rem', color: '#fff' }}>
          Unlock {featureName}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', maxWidth: 500, marginBottom: '1.75rem', lineHeight: 1.6, fontSize: '0.94rem' }}>
          {description || `Boost your rank with full access to ${featureName}, realistic CBT mock tests, and deep step-by-step AI derivations.`}
        </p>

        {/* Pricing Cards Comparison */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem', width: '100%', maxWidth: 520, marginBottom: '1.75rem', textAlign: 'left'
        }}>
          {/* Pro Monthly */}
          <div 
            onClick={() => navigate('settings')}
            style={{
              padding: '1.25rem', borderRadius: 14,
              background: 'rgba(18, 18, 30, 0.8)', border: '1px solid rgba(6, 182, 212, 0.4)',
              cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Monthly Pro</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem', margin: '0.4rem 0 0.2rem' }}>
              <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', fontFamily: 'Space Grotesk' }}>₹199</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/month</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Only ₹6.6/day · Cancel anytime</div>
          </div>

          {/* Annual Best Value */}
          <div 
            onClick={() => navigate('settings')}
            style={{
              padding: '1.25rem', borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(18, 18, 30, 0.9))',
              border: '1px solid rgba(245, 158, 11, 0.5)',
              cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
            }}
          >
            <div style={{
              position: 'absolute', top: -10, right: 12,
              background: 'linear-gradient(90deg, #f59e0b, #ef4444)',
              color: '#000', fontSize: '0.62rem', fontWeight: 800,
              padding: '2px 8px', borderRadius: 999, textTransform: 'uppercase'
            }}>
              SAVE 37% (BEST VALUE)
            </div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Full Year Pass</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem', margin: '0.4rem 0 0.2rem' }}>
              <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', fontFamily: 'Space Grotesk' }}>₹1,499</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/year</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>₹124/mo · Complete Exam Cycle</div>
          </div>
        </div>

        {/* Feature Checklist */}
        <ul style={{ textAlign: 'left', marginBottom: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', maxWidth: 480, width: '100%' }}>
          {[
            'Unlimited 24/7 AI Doubt Solving (No daily quota limits)',
            'Full 3-Hour Timed CBT Mock Tests with Negative Marking',
            'AI Weak Topics Diagnostic (Stop losing marks to traps)',
            'Step-by-Step Mathematical Derivations on all PYQs (2015-2026)',
            'Instant UPI Activation via GPay, PhonePe, Paytm QR + GST Invoice'
          ].map(f => (
            <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.88rem' }}>
              <CheckCircle size={16} style={{ color: 'var(--success)', flexShrink: 0 }} />
              {f}
            </li>
          ))}
        </ul>

        {/* Upgrade Call to Action */}
        <button 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%', maxWidth: 360, justifyContent: 'center', padding: '0.95rem 1.5rem', fontSize: '1.05rem', fontWeight: 700, boxShadow: '0 8px 30px rgba(6, 182, 212, 0.4)' }}
          onClick={() => navigate('settings')}
        >
          <Zap size={20} /> Upgrade to Pro — ₹199 <ArrowRight size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <ShieldCheck size={14} style={{ color: 'var(--success)' }} />
          <span>100% Secure Checkout via Razorpay · Instant Access</span>
        </div>

      </div>
    </div>
  )
}
