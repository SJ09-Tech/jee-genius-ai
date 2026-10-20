import { useState } from 'react'
import { X, Shield, FileText, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react'

export default function LegalModal({ initialTab = 'privacy', onClose }) {
  const [activeTab, setActiveTab] = useState(initialTab)

  return (
    <div 
      className="legal-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(5, 5, 10, 0.85)', backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.25rem'
      }}
    >
      <div 
        className="card"
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 780, maxHeight: '88vh',
          display: 'flex', flexDirection: 'column',
          background: '#0D0E15', border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 20, boxShadow: '0 25px 60px rgba(0,0,0,0.85)',
          overflow: 'hidden', animation: 'fade-in 0.2s ease-out'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'rgba(255,255,255,0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <img 
              src="/logo.png" 
              alt="JEE Genius AI" 
              style={{ width: 28, height: 28, borderRadius: 8, objectFit: 'cover' }} 
            />
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
              Legal & Compliance Center
            </h2>
          </div>
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={onClose} 
            style={{ padding: '0.4rem', borderRadius: '50%' }}
            aria-label="Close legal modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex', borderBottom: '1px solid var(--border)',
          background: 'var(--bg-secondary)', padding: '0.5rem 1rem 0', gap: '0.5rem',
          overflowX: 'auto'
        }}>
          {[
            { id: 'privacy', label: 'Privacy Policy', icon: Shield },
            { id: 'terms', label: 'Terms of Service', icon: FileText },
            { id: 'refund', label: 'Refund & Cancellation', icon: RefreshCw },
            { id: 'disclaimer', label: 'Disclaimers', icon: AlertTriangle }
          ].map(tab => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.6rem 1rem', border: 'none', background: 'transparent',
                  color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                  borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                  fontWeight: isActive ? 700 : 500, fontSize: '0.85rem', cursor: 'pointer',
                  transition: 'all 0.15s', whiteSpace: 'nowrap'
                }}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Content Body */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '1.5rem 2rem',
          fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-secondary)'
        }}>
          {activeTab === 'privacy' && (
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.15rem', marginBottom: '0.5rem' }}>Privacy Policy</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Effective Date: September 2026 | Last Updated: September 2026</p>
              
              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>1. Introduction & Scope</h4>
              <p>JEE Genius AI ("we", "our", or "us"), operated by SJ Tech, is committed to safeguarding the privacy of our users. This Privacy Policy details how we collect, store, process, and protect your personal information in compliance with the Digital Personal Data Protection (DPDP) Act 2023 and global privacy standards.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>2. Information We Collect</h4>
              <ul>
                <li><strong>Account Information:</strong> Name, email address, password hash (encrypted via bcrypt), and exam preferences (JEE Main/Advanced).</li>
                <li><strong>Usage & Learning Telemetry:</strong> Mock test scores, question responses, diagnostic accuracy, study streak counters, and AI chat queries.</li>
                <li><strong>Billing & Payment Information:</strong> Handled securely via our PCI-DSS compliant partner (Razorpay). We do not store, receive, or log credit card numbers, CVVs, or bank netbanking passwords.</li>
              </ul>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>3. How We Use Your Data</h4>
              <p>Your information is used strictly to provide personalized doubt resolution, generate mock tests, calculate accuracy diagnostics, issue GST invoices, and maintain platform security. We never sell, rent, or trade your personal information to third parties.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>4. AI Query Processing</h4>
              <p>Academic queries sent to the AI Mentor are processed using secure enterprise AI cloud infrastructure under zero-retention policies for model training. Your academic questions and study materials are never used to train public machine learning models.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>5. Data Deletion & User Rights (DPDP Act 2023)</h4>
              <p>You have the right to access, rectify, or permanently delete your account and all associated data at any time directly through the <em>Settings &gt; Danger Zone &gt; Delete Account</em> option in the application. Deletion immediately purges your profile, scores, and notes from our active databases.</p>
            </div>
          )}

          {activeTab === 'terms' && (
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.15rem', marginBottom: '0.5rem' }}>Terms of Service</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Effective Date: September 2026</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>1. Agreement to Terms</h4>
              <p>By registering for or using JEE Genius AI, you agree to be bound by these Terms of Service. If you are under 18 years of age, you represent that you have obtained consent from your parent or legal guardian.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>2. Educational License & Intellectual Property</h4>
              <p>All original study digests, high-yield formula sheets, visual mind maps, and mock evaluations provided on JEE Genius AI are the proprietary intellectual property of SJ Tech. You are granted a limited, personal, non-exclusive, non-transferable license to use the materials solely for personal preparation for competitive entrance exams.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>3. Academic Honesty & Prohibited Uses</h4>
              <p>You agree not to copy, redistribute, screenshot for public leak, resell, or scrape platform study materials. Reverse-engineering or automated scraping of our AI algorithms is strictly prohibited.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>4. Subscriptions & Billing</h4>
              <p>Paid subscriptions (Pro and Annual plans) grant full access to step-by-step derivations, mock evaluations, and formula downloads. Payments are processed securely in Indian Rupees (INR) with applicable 18% Goods and Services Tax (GST).</p>
            </div>
          )}

          {activeTab === 'refund' && (
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.15rem', marginBottom: '0.5rem' }}>Refund & Cancellation Policy</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Effective Date: September 2026</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>1. Digital Content & Subscription Policy</h4>
              <p>Because JEE Genius AI provides immediate, full access to digital educational resources (proprietary formula sheets, visual mind maps, and live AI evaluations upon upgrade), subscriptions are generally non-refundable once digital services have been utilized.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>2. 7-Day Technical Defect Guarantee</h4>
              <p>If you encounter a verified technical defect, accidental duplicate payment, or system failure that prevents you from accessing the service within <strong>7 days of purchase</strong>, you may request a 100% full refund by contacting support with your Razorpay payment ID.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>3. Cancellation of Auto-Renewal</h4>
              <p>You may cancel subscription auto-renewal at any time before the next billing cycle through your Settings page. You will continue to retain Pro access until the end of your prepaid period.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>4. Refund Processing Timeline</h4>
              <p>Approved refunds are processed through Razorpay to the original payment method (UPI, Debit/Credit Card, Net Banking) within 5 to 7 business days.</p>
            </div>
          )}

          {activeTab === 'disclaimer' && (
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.15rem', marginBottom: '0.5rem' }}>Educational & Legal Disclaimers</h3>
              
              <div style={{
                background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 12, padding: '1rem', margin: '1rem 0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)', fontWeight: 700, marginBottom: '0.3rem' }}>
                  <AlertTriangle size={18} />
                  Guidance Only — No Guaranteed Results
                </div>
                <p style={{ fontSize: '0.84rem', lineHeight: 1.6, margin: 0 }}>
                  JEE Genius AI is an AI-powered educational study assistant and practice portal. <strong>We do not guarantee admission to any IIT, NIT, IIIT, or university, nor do we guarantee any specific rank, marks, or percentile in JEE Main or JEE Advanced.</strong> Academic outcomes depend entirely on the individual student's personal preparation, hard work, and actual examination performance.
                </p>
              </div>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>Independent Educational Platform</h4>
              <p>JEE Genius AI is an independent product built by SJ Tech. It is not affiliated with, authorized by, sponsored by, or endorsed by the National Testing Agency (NTA), the Joint Admission Board (JAB), the Indian Institutes of Technology (IITs), or NCERT.</p>

              <h4 style={{ color: '#fff', marginTop: '1.2rem', marginBottom: '0.3rem' }}>Verification with Official Textbooks</h4>
              <p>AI-generated answers and solutions are created using advanced language models and algorithmic checks. While we strive for 100% mathematical and conceptual accuracy, students should always cross-verify complex formulas and reactions with official NCERT textbooks and NTA publications.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '1rem 1.5rem', borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'rgba(255,255,255,0.02)'
        }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            SJ Tech · JEE Genius AI Compliance
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
