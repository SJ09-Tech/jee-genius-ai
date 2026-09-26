import { useApp } from '../App'
import {
  LayoutDashboard, Brain, FlaskConical, BarChart3,
  ClipboardList, GitBranch, FileText, Newspaper,
  Settings, LogOut, Zap, ChevronRight, BookOpen,
  Target, TrendingUp, Bookmark, Pencil, ShieldCheck, Lock, Library, X, Smartphone, BookX
} from 'lucide-react'
import { triggerManualInstall } from './InstallPrompt'
import toast from 'react-hot-toast'

export default function Sidebar({ open, onClose }) {
  const { page, navigate, user, logout, examConfig } = useApp()

  const handleNav = (id) => {
    navigate(id)
    onClose?.()
  }

  const handleLogout = () => {
    onClose?.()
    logout()
  }

  const studentNav = [
    { id: 'dashboard',  label: 'Dashboard',     icon: LayoutDashboard },
    { id: 'tutor',      label: 'AI Mentor',     icon: Brain },
    { id: 'practice',  label: 'Live PYQ Exam',  icon: Target },
    { id: 'pyq',       label: 'PYQ Analyzer',   icon: TrendingUp },
    { id: 'mock',      label: 'Mock Test',       icon: ClipboardList },
    { id: 'ncert',     label: 'Library & NCERT',   icon: Library },
    { id: 'analytics', label: 'Analytics',      icon: BarChart3, isPremium: true },
    { id: 'weak',      label: 'Weak Topics',     icon: Brain, isPremium: true },
    { id: 'planner',   label: 'Study Planner',   icon: Pencil, isPremium: true },
    { id: 'formulas',  label: 'Formula Sheets',  icon: FlaskConical },
    { id: 'mindmap',   label: 'Mind Maps',       icon: GitBranch, isPremium: true },
    { id: 'notes',     label: 'Short Notes',     icon: BookOpen },
    { id: 'my-notes',  label: 'My Notes',        icon: FileText, isPremium: true },
    { id: 'bookmarks', label: 'Bookmarks',       icon: Bookmark },
    { id: 'mistakes',  label: 'Mistake Notebook', icon: BookX },
    { id: 'news',      label: `${examConfig?.shortName || 'Official'} Updates`, icon: Newspaper },
    { id: 'settings',  label: 'Settings',        icon: Settings },
  ]

  const adminNav = [
    { id: 'admin-kb',  label: 'Admin Dashboard', icon: ShieldCheck },
  ]

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      {/* Logo */}
      <div style={{ padding: '1.5rem 1.25rem 1rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img 
            src="/logo.png" 
            alt="JEE Genius AI" 
            style={{
              width: 40, height: 40, borderRadius: 12,
              objectFit: 'cover', flexShrink: 0,
              boxShadow: '0 0 16px rgba(6,182,212,0.4)',
              border: '1px solid rgba(6,182,212,0.3)'
            }} 
          />
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1rem', letterSpacing: '-0.02em', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
              JEE Genius AI
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {examConfig?.name || 'JEE Prep'} · AI Guru
            </div>
          </div>
          <button 
            className="mobile-close-btn"
            onClick={onClose}
            aria-label="Close Sidebar"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* User card */}
      {user && (
        <div style={{ margin: '1rem 0.75rem 0.5rem', padding: '0.75rem 1rem', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: 700, color: '#fff'
            }}>
              {user.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.name || 'Student'}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{user.plan || 'Free Plan'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.5rem 0', overflowY: 'auto' }}>
        <div style={{ padding: '0.5rem 1.5rem 0.4rem', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Student Tools
        </div>
        {studentNav.map(item => {
          const Icon = item.icon
          const isActive = page === item.id
          const isLocked = item.isPremium && user?.plan === 'free' && !user?.isAdmin
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              <Icon size={17} />
              <span style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                {item.label}
                {isLocked && <Lock size={12} style={{ color: 'var(--warning)', opacity: 0.8 }} />}
              </span>
              {isActive && <ChevronRight size={14} />}
            </button>
          )
        })}

        {user?.isAdmin && (
          <>
            <div style={{ padding: '0.75rem 1.5rem 0.4rem', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
              Admin
            </div>
            {adminNav.map(item => {
              const Icon = item.icon
              const isActive = page === item.id
              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNav(item.id)}
                >
                  <Icon size={17} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {isActive && <ChevronRight size={14} />}
                </button>
              )
            })}
          </>
        )}
      </nav>

      {/* Bottom upgrade + logout */}
      <div style={{ padding: '1rem 0.75rem', borderTop: '1px solid var(--border)' }}>
        {user?.plan === 'Free Plan' && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
            border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: 12, padding: '0.85rem', marginBottom: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <Zap size={14} style={{ color: 'var(--warning)' }} />
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Upgrade to Pro</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.6rem' }}>
              Unlimited AI queries, live PYQs & mock tests
            </div>
            <button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleNav('settings')}>
              ₹199/month →
            </button>
          </div>
        )}
        <button 
          className="nav-item" 
          onClick={async () => {
            const installed = await triggerManualInstall()
            if (!installed) {
              toast('Tap Share in Safari / Menu in Chrome and choose "Add to Home Screen"', { icon: '📱' })
            }
          }}
          style={{ color: 'var(--accent)', marginBottom: '0.25rem' }}
        >
          <Smartphone size={17} />
          <span style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            Install App
            <span style={{ fontSize: '0.62rem', background: 'rgba(6,182,212,0.18)', color: 'var(--accent)', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>PWA</span>
          </span>
        </button>
        <button className="nav-item" onClick={handleLogout} style={{ color: 'var(--danger)' }}>
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </aside>
  )
}
