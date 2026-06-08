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
  'admin-kb': AdminKnowledgeBase, 'my-notes': MyNotes
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [isLoggedIn, setIsLoggedIn] = useState(true)
  const [user, setUser] = useState({ name: 'Guest User', plan: 'free' })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)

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

  const PageComponent = PAGES[page] || Landing

  return (
    <AppContext.Provider value={{ page, navigate, isLoggedIn, user, login, logout, upgradeToPro }}>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#13131f', color: '#f1f5f9',
            border: '1px solid rgba(99,102,241,0.3)',
            fontFamily: 'Inter, sans-serif',
          },
        }}
      />

      {/* Not logged in → show Landing */}
      {!isLoggedIn && <Landing />}

      {/* Logged in but needs onboarding → 3-step flow */}
      {isLoggedIn && needsOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}

      {/* Logged in & onboarded → normal app */}
      {isLoggedIn && !needsOnboarding && (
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
