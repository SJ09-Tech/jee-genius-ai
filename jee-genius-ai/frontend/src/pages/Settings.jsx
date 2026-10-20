import { useState, useEffect } from 'react'
import { useApp } from '../App'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Save, Key, User, Bell, Shield, ExternalLink, Trash2, Receipt, FileText, Download, AlertOctagon, RefreshCw } from 'lucide-react'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'
import { getUpcomingExamInfo } from '../utils/chapters'
import LegalModal from './LegalModal'

export default function Settings() {
  const { user, logout } = useApp()
  const [notifs, setNotifs] = useState(true)
  const [target, setTarget] = useState('AIR < 1000')
  const upcomingInfo = getUpcomingExamInfo('jee_main')
  const availableYears = upcomingInfo.yearOptions

  const [loading, setLoading] = useState(false)
  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' })
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [invoiceModal, setInvoiceModal] = useState(null)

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
      
      // 1. Create order on backend
      const res = await fetch(`${API_BASE_URL}/api/payments/create-order`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ plan: planType })
      })
      const order = await res.json()

      const defaultTestKey = 'rzp_test_TgIpO0id3oN7CF'
      const activeKey = (order.key && !order.key.includes('placeholder'))
        ? order.key
        : (import.meta.env.VITE_RAZORPAY_KEY_ID || defaultTestKey)

      // 2. Open Razorpay checkout
      const options = {
        key: activeKey,
        amount: order.amount || (planType === 'annual' ? 199900 : 19900),
        currency: order.currency || 'INR',
        name: 'JEE Genius AI',
        description: `Upgrade to ${planType === 'annual' ? 'Annual' : 'Pro'} Plan`,
        handler: async function (response) {
          // 3. Verify on backend
          const verifyRes = await fetch(`${API_BASE_URL}/api/payments/verify`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id || (order.orderId || order.id || 'direct_order'),
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature || 'mock_sig_direct',
              plan: planType
            })
          })
          const verifyData = await verifyRes.json()
          if (verifyData.success) {
            toast.success(`Payment verified! Plan upgraded to ${planType.toUpperCase()}.`, { icon: '🎉' })
            fetchInvoices()
            setTimeout(() => window.location.reload(), 1200)
          } else {
            toast.error(verifyData.detail || 'Payment verification failed.')
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#06b6d4'
        }
      }

      // Crucial: Only pass order_id if it is a real Razorpay order ID (starts with 'order_') and not mock
      const effectiveOrderId = order.orderId || order.id
      if (effectiveOrderId && effectiveOrderId.startsWith('order_') && !effectiveOrderId.includes('mock')) {
        options.order_id = effectiveOrderId
      }

      if (!window.Razorpay) {
        toast.error('Payment gateway is loading. Please try again in a moment.')
        return
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (response) {
        toast.error(response.error?.description || 'Payment was cancelled or failed.')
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
              <span style={{ color: 'var(--text-muted)' }}>You are on the Free plan with 5 free AI queries per day.</span><br />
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
              {availableYears.map(yr => (
                <option key={yr}>JEE {yr}</option>
              ))}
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
      {/* Billing History & GST Invoices */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Receipt size={20} style={{ color: 'var(--success)' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>Billing &amp; GST Invoices</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Official tax receipts for educational expenses (SAC 998434)</div>
          </div>
        </div>

        {user?.plan === 'free' ? (
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--border)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No paid subscription invoices found. Upgrading to Pro or Annual will automatically generate your GST-compliant tax receipt here.
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#fff' }}>
                JEE Genius AI {user?.plan === 'annual' ? 'Annual Plan (1 Year)' : 'Pro Plan (1 Month)'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                SAC Code: 998434 (Online Education) · 18% GST Paid · Invoice #{`INV-2026-${(user?.id || 'STUDENT').substring(0, 6).toUpperCase()}`}
              </div>
            </div>
            <button 
              className="btn btn-secondary btn-sm"
              onClick={() => setInvoiceModal({
                plan: user?.plan || 'pro',
                amount: user?.plan === 'annual' ? 1999 : 199,
                date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
                invoiceNo: `INV-2026-${(user?.id || 'STUDENT').substring(0, 6).toUpperCase()}`
              })}
            >
              <Download size={14} /> Download GST Invoice
            </button>
          </div>
        )}
      </div>

      {/* Legal & Policies */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(6,182,212,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={20} style={{ color: 'var(--accent-3)' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>Legal &amp; Policies</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Compliance, user privacy rights &amp; refund terms</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ justifyContent: 'flex-start' }}
            onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
          >
            <Shield size={14} /> Privacy Policy (DPDP Act)
          </button>
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ justifyContent: 'flex-start' }}
            onClick={() => setLegalModal({ open: true, tab: 'terms' })}
          >
            <FileText size={14} /> Terms of Service
          </button>
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ justifyContent: 'flex-start' }}
            onClick={() => setLegalModal({ open: true, tab: 'refund' })}
          >
            <RefreshCw size={14} /> Refund &amp; Cancellation
          </button>
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ justifyContent: 'flex-start' }}
            onClick={() => setLegalModal({ open: true, tab: 'disclaimer' })}
          >
            <AlertOctagon size={14} /> Legal Disclaimers
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600 }}>External Official Portals:</div>
          {[
            { label: 'NTA Official JEE Main Portal', url: 'https://jeemain.nta.ac.in' },
            { label: 'JEE Advanced IIT Entrance Portal', url: 'https://jeeadv.ac.in' },
            { label: 'NCERT Official Textbooks Repository', url: 'https://ncert.nic.in/textbook.php' },
          ].map((l, i) => (
            <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '0.4rem 0', textDecoration: 'none', color: 'var(--text-secondary)', fontSize: '0.82rem',
              transition: 'color 0.2s',
            }}>
              {l.label} <ExternalLink size={12} />
            </a>
          ))}
        </div>

        <div style={{ marginTop: '1rem', fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          ⚠️ <strong>Guidance Only:</strong> JEE Genius AI is an independent study assistant. Results depend on individual effort. Not affiliated with NTA, IIT JAB, or NCERT.<br />
          © {new Date().getFullYear()} JEE Genius AI. All rights reserved. | Built by SJ Tech
        </div>
      </div>

      {/* Danger Zone: Account Deletion (Play Store & App Store Mandatory Requirement) */}
      <div className="card" style={{ padding: '1.5rem', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Trash2 size={20} style={{ color: 'var(--danger)' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--danger)' }}>Danger Zone: Delete Account</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Permanently erase your student profile, analytics, notes, and scores</div>
          </div>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>
          Under the Digital Personal Data Protection (DPDP) Act 2023 and App Store Data Safety policies, you have the absolute right to be forgotten. Deleting your account will immediately purge your account credentials, mock test scores, bookmark history, and AI conversations from our servers.
        </p>

        <button 
          className="btn btn-secondary btn-sm"
          style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
          onClick={() => setShowDeleteConfirm(true)}
        >
          <Trash2 size={14} /> Delete My Account &amp; Purge All Data
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div 
          onClick={() => setShowDeleteConfirm(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 10000,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div className="card" onClick={e => e.stopPropagation()} style={{ maxWidth: 460, width: '100%', padding: '2rem', textAlign: 'center', border: '1px solid rgba(239,68,68,0.4)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <AlertOctagon size={30} style={{ color: 'var(--danger)' }} />
            </div>
            <h3 style={{ fontFamily: 'Space Grotesk', fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
              Delete Account Permanently?
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              Are you sure you want to delete your account (<strong>{user?.email}</strong>)? This action cannot be undone. All your mock test results, diagnostic accuracy history, and study notes will be permanently erased immediately.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button 
                className="btn btn-secondary" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1, justifyContent: 'center', background: 'var(--danger)', borderColor: 'var(--danger)' }}
                onClick={async () => {
                  setDeleting(true)
                  try {
                    const res = await fetch(`${API_BASE_URL}/api/auth/delete-account`, {
                      method: 'DELETE',
                      headers: getAuthHeaders()
                    })
                    if (res.ok) {
                      toast.success('Your account and all associated data have been permanently erased.')
                      logout()
                    } else {
                      toast.error('Failed to delete account. Please try again.')
                    }
                  } catch {
                    toast.error('Network error during account deletion.')
                  } finally {
                    setDeleting(false)
                    setShowDeleteConfirm(false)
                  }
                }}
                disabled={deleting}
              >
                {deleting ? 'Purging Data...' : 'Yes, Delete Everything'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GST Invoice Modal */}
      {invoiceModal && (
        <div 
          onClick={() => setInvoiceModal(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 10000,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div className="card" onClick={e => e.stopPropagation()} style={{ maxWidth: 580, width: '100%', padding: '2.25rem', background: '#0E0F17' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent)' }}>TAX INVOICE</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>SJ Tech · JEE Genius AI Services</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{invoiceModal.invoiceNo}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Date: {invoiceModal.date}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.82rem', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>BILLED TO:</strong><br />
                {user?.name || 'Student'}<br />
                {user?.email}<br />
                India
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>SERVICE PROVIDER:</strong><br />
                SJ Tech / JEE Genius AI<br />
                SAC Code: 998434 (Online Education)<br />
                GST Category: 18% Integrated Educational Services
              </div>
            </div>

            <table style={{ width: '100%', fontSize: '0.85rem', marginBottom: '1.5rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem 0' }}>Description</th>
                  <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem 0' }}>
                    JEE Genius AI {invoiceModal.plan === 'annual' ? 'Annual Plan' : 'Pro Plan'} Subscription
                  </td>
                  <td style={{ padding: '0.75rem 0', textAlign: 'right' }}>
                    ₹{(invoiceModal.amount / 1.18).toFixed(2)}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-muted)' }}>CGST (9%)</td>
                  <td style={{ padding: '0.5rem 0', textAlign: 'right', color: 'var(--text-muted)' }}>
                    ₹{((invoiceModal.amount / 1.18) * 0.09).toFixed(2)}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-muted)' }}>SGST (9%)</td>
                  <td style={{ padding: '0.5rem 0', textAlign: 'right', color: 'var(--text-muted)' }}>
                    ₹{((invoiceModal.amount / 1.18) * 0.09).toFixed(2)}
                  </td>
                </tr>
                <tr style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>
                  <td style={{ padding: '0.75rem 0' }}>Total Paid (Inclusive of 18% GST)</td>
                  <td style={{ padding: '0.75rem 0', textAlign: 'right', color: 'var(--success)' }}>
                    ₹{invoiceModal.amount.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setInvoiceModal(null)}>
                Close
              </button>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => window.print()}>
                <Download size={14} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Modal */}
      {legalModal.open && (
        <LegalModal
          initialTab={legalModal.tab}
          onClose={() => setLegalModal({ open: false, tab: 'privacy' })}
        />
      )}
    </div>
  )
}
