import { Lock, Zap, CheckCircle } from 'lucide-react'
import { useApp } from '../App'

export default function PremiumGate({ featureName, description, children }) {
  const { user, navigate } = useApp()
  // Admin automatically gets premium access
  const isPremium = user?.plan === 'pro' || user?.plan === 'annual' || user?.isAdmin

  if (isPremium) {
    return <>{children}</>
  }

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '65vh', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      
      {/* Blurred background preview */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, filter: 'blur(10px) opacity(0.25)', pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ padding: '2rem' }}>
          {children}
        </div>
      </div>

      {/* Paywall Overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(circle at center, rgba(18, 18, 20, 0.94) 0%, rgba(0, 0, 0, 0.98) 100%)',
        padding: '2rem', textAlign: 'center', zIndex: 10
      }}>
        
        <div style={{ width: 64, height: 64, borderRadius: 32, background: 'rgba(13, 148, 136, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 0 40px var(--accent-glow)' }}>
          <Lock size={32} style={{ color: 'var(--accent)' }} />
        </div>

        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'Space Grotesk', marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          Unlock {featureName}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', maxWidth: 460, marginBottom: '1.75rem', lineHeight: 1.6, fontSize: '0.92rem' }}>
          {description || `Upgrade to Pro to access ${featureName}, full step-by-step solutions, and unlimited AI Tutor queries.`}
        </p>

        <ul style={{ textAlign: 'left', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {['Unlimited AI Doubt Solving & Mentorship', 'Detailed PYQ Step-by-Step Numerical Solutions', 'Advanced Chapter Analytics & Custom Roadmaps', 'Upload & Chat with your personal Notes'].map(f => (
            <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.9rem' }}>
              <CheckCircle size={17} style={{ color: 'var(--success)', flexShrink: 0 }} />
              {f}
            </li>
          ))}
        </ul>

        <button 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%', maxWidth: 320, justifyContent: 'center', padding: '0.9rem', fontSize: '1.05rem' }}
          onClick={() => navigate('settings')}
        >
          <Zap size={20} /> Upgrade to Pro
        </button>

      </div>
    </div>
  )
}
