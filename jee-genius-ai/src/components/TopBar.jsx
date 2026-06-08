import { useApp } from '../App'
import { Menu, Bell, Search, Zap } from 'lucide-react'

export default function TopBar({ onMenuClick }) {
  const { page, user } = useApp()

  const titles = {
    dashboard: 'Dashboard',
    tutor: 'AI Tutor',
    formulas: 'Formula Sheets',
    pyq: 'PYQ Analyzer',
    mock: 'Mock Test',
    mindmap: 'Mind Maps',
    notes: 'Short Notes',
    news: 'NTA News & Updates',
    settings: 'Settings',
  }

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(15,15,26,0.85)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border)',
      padding: '0.85rem 1.5rem',
      display: 'flex', alignItems: 'center', gap: '1rem'
    }}>
      <button className="hamburger" onClick={onMenuClick} style={{ display: 'flex' }}>
        <Menu size={22} />
      </button>

      <div style={{ flex: 1 }}>
        <h1 style={{ fontFamily: 'Space Grotesk', fontSize: '1.1rem', fontWeight: 700 }}>
          {titles[page] || 'JEE Genius AI'}
        </h1>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          JEE Mains & Advanced Preparation
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {user?.plan === 'Free Plan' && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
            padding: '0.3rem 0.75rem', borderRadius: '999px',
            fontSize: '0.75rem', color: 'var(--warning)', fontWeight: 600
          }}>
            <Zap size={12} />
            Free Plan
          </div>
        )}
        <button className="btn btn-ghost" style={{ padding: '0.5rem', borderRadius: '50%', position: 'relative' }}>
          <Bell size={18} />
          <span style={{
            position: 'absolute', top: 6, right: 6,
            width: 7, height: 7, borderRadius: '50%',
            background: 'var(--accent)', border: '2px solid var(--bg-secondary)'
          }} />
        </button>
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.85rem', fontWeight: 700, color: '#fff', cursor: 'pointer'
        }}>
          {user?.name?.[0]?.toUpperCase() || 'S'}
        </div>
      </div>
    </header>
  )
}
