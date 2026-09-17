import { useState, useEffect } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Save, Key, User, Bell, Shield, ExternalLink } from 'lucide-react'

export default function Settings() {
  const { user } = useApp()
  const [notifs, setNotifs] = useState(true)
  const [target, setTarget] = useState('AIR < 1000')

  const [loading, setLoading] = useState(false)

  // Load Razorpay Script
  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    document.body.appendChild(script)
  }, [])

  const handleUpgrade = async (planType) => {
    try {
      setLoading(true)
      const token = localStorage.getItem('sjtech_token')
      
      // 1. Create order on backend
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ plan: planType })
      })
      const order = await res.json()

      // 2. Open Razorpay checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder', // Should be public key
        amount: order.amount,
        currency: order.currency,
        name: 'JEE Genius AI',
        description: `Upgrade to ${planType === 'annual' ? 'Annual' : 'Pro'} Plan`,
        order_id: order.id,
        handler: async function (response) {
          // 3. Verify on backend
          const verifyRes = await fetch(`${import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'}/api/payments/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan: planType
            })
          })
          const verifyData = await verifyRes.json()
          if (verifyData.success) {
            toast.success('Payment successful! Plan upgraded.')
            window.location.reload() // Reload to get new user data
          } else {
            toast.error('Payment verification failed.')
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: 'var(--accent)'
        }
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (response) {
        toast.error(response.error.description)
      })
      rzp.open()
    } catch (err) {
      console.error(err)
      toast.error('Failed to initiate payment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-body" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>⚙️ Settings</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Configure your JEE Genius AI experience.</p>
      </div>

      {/* Subscription Plan */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '2rem', border: '1px solid rgba(13,148,136,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(13,148,136,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Key size={20} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>Subscription Plan</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Your current access level</div>
          </div>
          <span style={{ marginLeft: 'auto', padding: '0.2rem 0.6rem', borderRadius: 999, background: 'rgba(16,185,129,0.15)', color: 'var(--success)', fontSize: '0.75rem', fontWeight: 700 }}>Active</span>
        </div>

        <div style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: 10, padding: '1rem', fontSize: '0.85rem', lineHeight: 1.7 }}>
          <strong style={{ color: 'var(--accent-3)', fontSize: '1rem' }}>Current Plan: {user?.plan === 'pro' ? 'Pro' : user?.plan === 'annual' ? 'Annual' : 'Free'}</strong><br />
          {user?.plan === 'free' ? (
            <>
              <span style={{ color: 'var(--text-muted)' }}>You are on the Free plan. You have limited daily AI queries (10/day).</span><br />
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button 
                  className="btn btn-primary btn-sm" 
                  onClick={() => handleUpgrade('pro')}
                  disabled={loading}
                >
                  Upgrade to Pro (₹199/mo)
                </button>
                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={() => handleUpgrade('annual')}
                  disabled={loading}
                  style={{ background: 'var(--warning)', color: '#000' }}
                >
                  Upgrade to Annual (₹1999/yr)
                </button>
              </div>
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>Enjoy unlimited access to all AI features!</span>
          )}
        </div>
      </div>

      {/* Profile */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(139,92,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={20} style={{ color: 'var(--accent-2)' }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>Profile & Goals</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>NAME</label>
            <input className="input" defaultValue={user?.name || ''} placeholder="Your name" />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>EMAIL</label>
            <input className="input" defaultValue={user?.email || ''} placeholder="Email" type="email" />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>TARGET RANK</label>
            <select className="input" value={target} onChange={e => setTarget(e.target.value)}>
              <option>AIR &lt; 100</option>
              <option>AIR &lt; 500</option>
              <option>AIR &lt; 1000</option>
              <option>AIR &lt; 5000</option>
              <option>AIR &lt; 10000</option>
              <option>Top NIT</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>EXAM YEAR</label>
            <select className="input">
              <option>JEE 2025</option>
              <option>JEE 2026</option>
              <option>JEE 2027</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => toast.success('Profile saved!')}>
          <Save size={14} /> Save Profile
        </button>
      </div>

      {/* Notifications */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={20} style={{ color: 'var(--warning)' }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>Notifications</div>
        </div>
        {[
          { label: 'JEE Exam date reminders', desc: 'Alerts for registration, admit card, exam & result dates' },
          { label: 'NTA official updates', desc: 'Important notifications from NTA website' },
          { label: 'Daily study reminder', desc: 'Remind me to study every day at 8 PM' },
          { label: 'Mock test streaks', desc: 'Celebrate your consistency milestones' },
        ].map((n, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{n.label}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{n.desc}</div>
            </div>
            <div
              onClick={() => setNotifs(!notifs)}
              style={{
                width: 44, height: 24, borderRadius: 999, cursor: 'pointer',
                background: notifs ? 'var(--accent)' : 'var(--bg-card-hover)',
                position: 'relative', transition: 'background 0.3s',
                flexShrink: 0,
              }}
            >
              <div style={{
                width: 18, height: 18, borderRadius: '50%', background: '#fff',
                position: 'absolute', top: 3, left: notifs ? 23 : 3,
                transition: 'left 0.3s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
              }} />
            </div>
          </div>
        ))}
      </div>

      {/* About / Legal */}
      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(6,182,212,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={20} style={{ color: 'var(--accent-3)' }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>About & Legal</div>
        </div>
        {[
          { label: 'NTA Official JEE Main', url: 'https://jeemain.nta.ac.in' },
          { label: 'JEE Advanced Official', url: 'https://jeeadv.ac.in' },
          { label: 'IIT-PAL Free Lectures (NTA)', url: 'https://nta.ac.in' },
        ].map((l, i) => (
          <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.7rem 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none',
            textDecoration: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem',
            transition: 'color 0.2s',
          }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
          >
            {l.label} <ExternalLink size={13} />
          </a>
        ))}
        <div style={{ marginTop: '1.25rem', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
          JEE Genius AI v1.0 | Built by SJ Tech<br />
          AI-generated content is for educational reference only. Always verify with NCERT and official NTA sources.<br />
          © {new Date().getFullYear()} JEE Genius AI. All rights reserved.
        </div>
      </div>
    </div>
  )
}
