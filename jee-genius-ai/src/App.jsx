import { useState, createContext, useContext, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import AITutor from './pages/AITutor'
import FormulaSheet from './pages/FormulaSheet'
import PYQAnalyzer from './pages/PYQAnalyzer'
import MockTest from './pages/MockTest'
import MindMap from './pages/MindMap'
import ShortNotes from './pages/ShortNotes'
import NewsBoard from './pages/NewsBoard'
import Settings from './pages/Settings'
import PracticeWindow from './pages/PracticeWindow'
import Onboarding from './pages/Onboarding'
import WeakTopics from './pages/WeakTopics'
import Analytics from './pages/Analytics'
import StudyPlanner from './pages/StudyPlanner'
import Bookmarks from './pages/Bookmarks'
import AdminKnowledgeBase from './pages/AdminKnowledgeBase'
import MyNotes from './pages/MyNotes'
import NCERTLibrary from './pages/NCERTLibrary'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'

export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const PAGES = {
  landing: Landing, dashboard: Dashboard, tutor: AITutor,
  formulas: FormulaSheet, pyq: PYQAnalyzer, mock: MockTest,
  mindmap: MindMap, notes: ShortNotes, news: NewsBoard, settings: Settings,
  practice: PracticeWindow, weak: WeakTopics, analytics: Analytics,
  planner: StudyPlanner, bookmarks: Bookmarks,
  'admin-kb': AdminKnowledgeBase, 'my-notes': MyNotes, ncert: NCERTLibrary
}

export default function App() {
  const [page, setPage] = useState('landing')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [user, setUser] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)

  // Verify token on load
  useEffect(() => {
    const token = localStorage.getItem('sjtech_token')
    if (token) {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.user) {
            setUser(data.user)
            setIsLoggedIn(true)
            // Check if returning user has already completed onboarding
            const hasOnboarded = !!localStorage.getItem('jg_onboarding')
            setNeedsOnboarding(!hasOnboarded)
            if (hasOnboarded) setPage('dashboard')
          } else {
            localStorage.removeItem('sjtech_token')
          }
        })
        .catch(() => localStorage.removeItem('sjtech_token'))
        .finally(() => setIsInitializing(false))
    } else {
      setIsInitializing(false)
    }
  }, [])

  const navigate = (p) => { setPage(p); setSidebarOpen(false) }

  const login = (userData) => {
    setUser(userData)
    setIsLoggedIn(true)
    // New login → check if they need onboarding
    const hasOnboarded = !!localStorage.getItem('jg_onboarding')
    if (!hasOnboarded) {
      setNeedsOnboarding(true)
    } else {
      navigate('dashboard')
    }
  }

  const logout = () => {
    setUser(null)
    setIsLoggedIn(false)
    setNeedsOnboarding(false)
    localStorage.removeItem('sjtech_token')
    navigate('landing')
  }

  const upgradeToPro = () => {
    setUser(prev => ({ ...prev, plan: 'pro' }))
  }

  const handleOnboardingComplete = () => {
    setNeedsOnboarding(false)
    navigate('dashboard')
  }

  let PageComponent = PAGES[page] || Landing
  
  if (page === 'admin-kb' && !user?.isAdmin) {
    PageComponent = () => (
      <div className="page-body" style={{ textAlign: 'center', marginTop: '10vh' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '2rem', marginBottom: '1rem' }}>Unauthorized</h2>
        <p style={{ color: 'var(--text-muted)' }}>You do not have permission to view the Admin Panel.</p>
        <button className="btn btn-primary" onClick={() => navigate('dashboard')} style={{ marginTop: '1.5rem' }}>Go to Dashboard</button>
      </div>
    )
  }

  return (
    <AppContext.Provider value={{ page, navigate, isLoggedIn, user, login, logout, upgradeToPro }}>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#121214', color: '#f8fafc',
            border: '1px solid rgba(13,148,136,0.3)',
            fontFamily: 'Inter, sans-serif',
          },
        }}
      />

      {/* Loading state while checking token */}
      {isInitializing && (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
          <span className="spinner" style={{ width: 30, height: 30, borderWidth: 3 }} />
        </div>
      )}

      {/* Not logged in → show Landing */}
      {!isInitializing && !isLoggedIn && <Landing />}

      {/* Logged in but needs onboarding → 3-step flow */}
      {!isInitializing && isLoggedIn && needsOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}

      {/* Logged in & onboarded → normal app */}
      {!isInitializing && isLoggedIn && !needsOnboarding && (
        <div className="page-wrapper">
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <div className="main-content">
            <TopBar onMenuClick={() => setSidebarOpen(true)} />
            <PageComponent />
          </div>
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
            />
          )}
        </div>
      )}
    </AppContext.Provider>
  )
}
