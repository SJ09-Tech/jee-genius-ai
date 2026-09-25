import { useApp } from '../App'
import { canQuery, getTodayCount, PLANS } from '../utils/aiCore'
import { Zap } from 'lucide-react'

// Shows a banner when free user is near/at their daily limit
export default function QueryLimitBanner({ onUpgrade }) {
  const { user, navigate } = useApp()
  const plan = user?.plan || 'free'
  if (plan !== 'free') return null

  const limit = PLANS.free.queriesPerDay
  const used = getTodayCount()
  const remaining = Math.max(0, limit - used)
  const exhausted = remaining === 0

  if (used === 0) return null // Show only when they've used at least 1

  return (
    <div style={{
      margin: '0 0 1rem',
      padding: '0.85rem 1.25rem',
      borderRadius: 'var(--radius)',
      background: exhausted ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.08)',
      border: `1px solid ${exhausted ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <Zap size={16} style={{ color: exhausted ? 'var(--danger)' : 'var(--warning)', flexShrink: 0 }} />
        <span style={{ fontSize: '0.88rem', color: exhausted ? 'var(--danger)' : 'var(--warning)', fontWeight: 600 }}>
          {exhausted
            ? `🚫 Daily AI limit reached (${limit}/${limit}). Upgrade to Pro for unlimited 24/7 AI access.`
            : `⚡ ${remaining} of ${limit} free AI queries remaining today.`}
        </span>
      </div>
      <button
        className="btn btn-primary btn-sm"
        onClick={() => navigate('settings')}
        style={{ flexShrink: 0, fontWeight: 700 }}
      >
        Upgrade to Pro (₹199) →
      </button>
    </div>
  )
}
