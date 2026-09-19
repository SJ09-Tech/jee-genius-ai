import { LayoutDashboard, Brain, Target, ClipboardList, Menu } from 'lucide-react'

export default function MobileBottomNav({ activePage, onNavigate, onOpenMenu }) {
  const primaryTabs = [
    { id: 'dashboard', label: 'Home',      icon: LayoutDashboard },
    { id: 'tutor',     label: 'AI Mentor', icon: Brain },
    { id: 'practice',  label: 'Practice',  icon: Target },
    { id: 'mock',      label: 'Mock Test', icon: ClipboardList },
  ]

  const isPrimaryActive = primaryTabs.some(t => t.id === activePage)

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      {primaryTabs.map(tab => {
        const Icon = tab.icon
        const isActive = activePage === tab.id
        return (
          <button
            key={tab.id}
            className={`mobile-nav-tab ${isActive ? 'active' : ''}`}
            onClick={() => onNavigate(tab.id)}
            aria-label={tab.label}
          >
            <Icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
            <span className="mobile-nav-label">{tab.label}</span>
          </button>
        )
      })}

      {/* More / Menu Drawer Trigger */}
      <button
        className={`mobile-nav-tab ${!isPrimaryActive ? 'active' : ''}`}
        onClick={onOpenMenu}
        aria-label="All Tools & More"
      >
        <Menu size={20} strokeWidth={!isPrimaryActive ? 2.4 : 1.8} />
        <span className="mobile-nav-label">{!isPrimaryActive ? 'Tools' : 'More'}</span>
      </button>
    </nav>
  )
}
