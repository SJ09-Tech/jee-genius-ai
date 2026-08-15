import { Lock, Zap, CheckCircle } from 'lucide-react'
import { useApp } from '../App'

export default function PremiumGate({ featureName, description, children }) {
  const { user, navigate } = useApp()
  // Admin automatically gets premium access
  const isPremium = user?.plan === 'pro' || user?.plan === 'annual' || user?.email === 'admin@sjtech.com'

  if (isPremium) {
    return <>{children}</>
  }

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '60vh', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      
      {/* Blurred background preview */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, filter: 'blur(12px) opacity(0.3)', pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ padding: '2rem' }}>
          {children}
        </div>
      </div>

      {/* Paywall Overlay */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(to top, var(--bg-dark) 40%, transparent)', padding: '2rem', textAlign: 'center' }}>
        
        <div style={{ width: 64, height: 64, borderRadius: 32, background: 'rgba(13, 148, 136, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', boxShadow: '0 0 40px rgba(13, 148, 136, 0.4)' }}>
          <Lock size={32} style={{ color: 'var(--accent)' }} />
        </div>

        <h2 style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Space Grotesk', marginBottom: '1rem', color: 'var(--text-primary)' }}>
          Unlock {featureName}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', maxWidth: 400, marginBottom: '2rem', lineHeight: 1.6 }}>
          {description || `Upgrade to Pro to access ${featureName}, full step-by-step solutions, and unlimited AI Tutor queries.`}
        </p>

        <ul style={{ textAlign: 'left', marginBottom: '2.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          {['Unlimited AI Doubt Solving', 'Detailed PYQ Step-by-Step Solutions', 'Advanced Analytics & Study Planner', 'Upload & Chat with your own Notes'].map(f => (
            <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)', fontWeight: 500 }}>
              <CheckCircle size={18} style={{ color: 'var(--success)' }} />
              {f}
            </li>
          ))}
        </ul>

        <button 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%', maxWidth: 320, justifyContent: 'center', padding: '1rem', fontSize: '1.1rem' }}
          onClick={() => navigate('settings')}
        >
          <Zap size={20} /> Upgrade to Pro
        </button>

      </div>
    </div>
  )
}
