/**
 * ===============================================================================
 * JEE GENIUS AI — MASTER FRONTEND APPLICATION CONTROLLER (App.jsx)
 * ===============================================================================
 * FOUNDER'S GUIDE TO THIS FILE:
 * - This file is the "Main Control Tower" of your entire website.
 * - It decides what the student sees on their screen:
 *   1. If they are NOT logged in -> Shows the shiny Landing Page.
 *   2. If they just signed up -> Takes them through the 3-step Onboarding setup.
 *   3. If they ARE logged in -> Draws the Sidebar navigation, TopBar, and whatever
 *      page they clicked on (Dashboard, AI Tutor, Mock Test, Formula Sheets, etc.).
 * - It also manages the Global Theme (switching between JEE Main teal & JEE Adv electric blue).
 * ===============================================================================
 */

import { useState, createContext, useContext, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'

// All Page Components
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
import Library from './pages/Library'
import MistakeNotebook from './pages/MistakeNotebook'

// Layout & Security Components
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import MobileBottomNav from './components/MobileBottomNav'
import InstallPrompt from './components/InstallPrompt'
import ErrorBoundary from './components/ErrorBoundary'

// Utilities & Config
import { getExamConfig, EXAMS_CONFIG } from './utils/chapters'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from './utils/apiConfig'

// -------------------------------------------------------------------------------
// 1. GLOBAL CONTEXT (The Company Walkie-Talkie)
// -------------------------------------------------------------------------------
// What is React Context?
// Without Context, if the Dashboard wanted to know the student's name, you'd have
// to pass it down through 10 files like a game of telephone!
// AppContext is like a company walkie-talkie: any screen in the entire app can
// simply call `useApp()` to find out who is logged in, switch pages, or upgrade plan.
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

// -------------------------------------------------------------------------------
// -------------------------------------------------------------------------------
// 2. THE PAGE REGISTRY (The Menu of Screens)
// -------------------------------------------------------------------------------
const PAGES = {
  landing: Landing,
  dashboard: Dashboard,
  tutor: AITutor,
  formulas: FormulaSheet,
  'formula-sheet': FormulaSheet,
  pyq: PYQAnalyzer,
  'pyq-analyzer': PYQAnalyzer,
  mock: MockTest,
  'mock-test': MockTest,
  mindmap: MindMap,
  'mind-map': MindMap,
  notes: ShortNotes,
  'short-notes': ShortNotes,
  news: NewsBoard,
  settings: Settings,
  practice: PracticeWindow,
  practice_bookmarks: PracticeWindow,
  weak: WeakTopics,
  'weak-topics': WeakTopics,
  analytics: Analytics,
  planner: StudyPlanner,
  'study-planner': StudyPlanner,
  bookmarks: Bookmarks,
  mistakes: MistakeNotebook,
  'mistake-notebook': MistakeNotebook,
  'admin-kb': AdminKnowledgeBase,
  'my-notes': MyNotes,
  ncert: Library,
  library: Library
}

export default function App() {
  // ── Short-term memory (State Variables) ──────────────────────────────────────
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jg_user')
      if (saved) return JSON.parse(saved)
    } catch (e) { /* ignore */ }
    return null
  })
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return !!(getAuthToken() && localStorage.getItem('jg_user'))
  })

  // Which screen is currently open? If logged in, NEVER default to 'landing'
  const [page, setPage] = useState(() => {
    const hasAuth = !!(getAuthToken() && localStorage.getItem('jg_user'))
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace(/^#\/?/, '').trim()
      if (hash && PAGES[hash] && hash !== 'landing') return hash
      const savedPage = localStorage.getItem('jg_last_page')
      if (hasAuth && savedPage && PAGES[savedPage] && savedPage !== 'landing') return savedPage
    }
    return hasAuth ? 'dashboard' : 'landing'
  })

  const [sidebarOpen, setSidebarOpen] = useState(false)// Is the mobile drawer open?
  const [needsOnboarding, setNeedsOnboarding] = useState(false) // First-time user setup?
  const [isInitializing, setIsInitializing] = useState(() => !localStorage.getItem('jg_user'))    // Checking saved login on boot?
  
  // ── Selected Exam State ('jee_main' or 'jee_adv') ───────────────────────────
  // Remembers if the student is studying for JEE Main or JEE Advanced.
  const [selectedExam, setSelectedExamState] = useState(() => {
    const saved = localStorage.getItem('jg_selected_exam')
    return (saved && EXAMS_CONFIG[saved]) ? saved : 'jee_main'
  })

  // Function to switch exams and change app theme colors dynamically
  const setSelectedExam = (examId) => {
    const validId = EXAMS_CONFIG[examId] ? examId : 'jee_main'
    setSelectedExamState(validId)
    localStorage.setItem('jg_selected_exam', validId)
    document.documentElement.setAttribute('data-theme', validId)
  }

  // Reactive theme trigger whenever selectedExam changes
  useEffect(() => {
    const validTheme = EXAMS_CONFIG[selectedExam] ? selectedExam : 'jee_main'
    document.documentElement.setAttribute('data-theme', validTheme)
  }, [selectedExam])

  // Sync page state when user uses browser back/forward buttons
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim()
      if (hash && PAGES[hash]) {
        setPage(hash)
      }
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  // -----------------------------------------------------------------------------
  // 3. AUTOMATIC LOGIN VERIFICATION (Checking the VIP Wristband)
  // -----------------------------------------------------------------------------
  // When a student refreshes their browser, this useEffect runs automatically.
  // It checks Chrome's localStorage for 'sjtech_token'. If found, it asks the backend:
  // "Is this wristband still valid?" If yes, logs them in instantly with zero typing!
  // CRITICAL: Never evict token on temporary network errors (e.g. server restart/deploy).
  useEffect(() => {
    const token = getAuthToken()
    if (token) {
      fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: getAuthHeaders()
      })
        .then(async (res) => {
          if (res.status === 401) {
            // Token is explicitly expired or invalid
            localStorage.removeItem('sjtech_token')
            localStorage.removeItem('jg_user')
            localStorage.removeItem('jg_last_page')
            setUser(null)
            setIsLoggedIn(false)
            setPage('landing')
            return
          }
          if (res.ok) {
            const data = await res.json()
            if (data.user) {
              setUser(data.user)
              setIsLoggedIn(true)
              localStorage.setItem('jg_user', JSON.stringify(data.user))
              const hasOnboarded = !!(localStorage.getItem('jg_onboarding') || data.user.hasOnboarded || data.user.isAdmin)
              setNeedsOnboarding(!hasOnboarded)
              // Ensure authenticated user is always on a dashboard or content page, never landing
              setPage(prev => (prev === 'landing' ? 'dashboard' : prev))
            }
          }
        })
        .catch((err) => {
          console.warn('[App Auth] Server temporarily unreachable; keeping local session active:', err)
          // Keep local cached user session active across server redeploys and cold starts!
        })
        .finally(() => setIsInitializing(false))
    } else {
      setIsInitializing(false)
    }
  }, [])

  // ── Navigation helpers ───────────────────────────────────────────────────────
  const navigate = (p) => {
    const target = (isLoggedIn && p === 'landing') ? 'dashboard' : p
    setPage(target)
    setSidebarOpen(false)
    if (typeof window !== 'undefined') {
      localStorage.setItem('jg_last_page', target)
      window.location.hash = target
    }
  }

  const login = (userData) => {
    setUser(userData)
    setIsLoggedIn(true)
    if (userData) {
      localStorage.setItem('jg_user', JSON.stringify(userData))
    }
    const hasOnboarded = !!(localStorage.getItem('jg_onboarding') || userData?.hasOnboarded || userData?.isAdmin)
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
    localStorage.removeItem('jg_user')
    localStorage.removeItem('jg_last_page')
    if (typeof window !== 'undefined') {
      window.location.hash = ''
    }
    setPage('landing')
  }

  const upgradeToPro = () => {
    setUser(prev => ({ ...prev, plan: 'pro' }))
  }

  const handleOnboardingComplete = (prefs) => {
    if (prefs?.exams?.length) {
      setSelectedExam(prefs.exams[0])
    }
    setNeedsOnboarding(false)
    navigate('dashboard')
  }

  // ── Determine which screen component to display ─────────────────────────────
  // Critical Guard: If user is logged in, never display Landing page inside authenticated wrapper!
  let PageComponent = (isLoggedIn && page === 'landing')
    ? Dashboard
    : (PAGES[page] || (isLoggedIn ? Dashboard : Landing))
  
  // Security guard for the Founder's Admin Panel:
  // If a student tries to open '/admin-kb' without isAdmin: true, show Unauthorized!
  if (page === 'admin-kb' && !user?.isAdmin) {
    PageComponent = () => (
      <div className="page-body" style={{ textAlign: 'center', marginTop: '10vh' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '2rem', marginBottom: '1rem' }}>Unauthorized</h2>
        <p style={{ color: 'var(--text-muted)' }}>You do not have permission to view the Admin Panel.</p>
        <button className="btn btn-primary" onClick={() => navigate('dashboard')} style={{ marginTop: '1.5rem' }}>Go to Dashboard</button>
      </div>
    )
  }

  const examConfig = getExamConfig(selectedExam)

  // -----------------------------------------------------------------------------
  // 4. THE RENDER TREE (What Gets Drawn on the Screen)
  // -----------------------------------------------------------------------------
  return (
    <AppContext.Provider value={{ 
      page, navigate, isLoggedIn, user, login, logout, upgradeToPro,
      selectedExam, setSelectedExam, examConfig, examsConfig: EXAMS_CONFIG
    }}>
      {/* Toast Notifications (the little popups in the corner like "Copied!" or "Score saved!") */}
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



      {/* 1. Loading state while verifying login */}
      {isInitializing && (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
          <span className="spinner" style={{ width: 30, height: 30, borderWidth: 3 }} />
        </div>
      )}

      {/* 2. Not logged in → Show the Landing Page */}
      {!isInitializing && !isLoggedIn && <Landing />}

      {/* 3. Logged in but first time → Show the 3-Step Onboarding */}
      {!isInitializing && isLoggedIn && needsOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}

      {/* 4. Logged in and ready → Draw the full application layout */}
      {!isInitializing && isLoggedIn && !needsOnboarding && (
        <div className="page-wrapper">
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <div className="main-content">
            <TopBar onMenuClick={() => setSidebarOpen(true)} />
            <ErrorBoundary key={page}>
              <PageComponent />
            </ErrorBoundary>
          </div>
          {!sidebarOpen && (
            <MobileBottomNav
              activePage={page}
              onNavigate={navigate}
              onOpenMenu={() => setSidebarOpen(true)}
            />
          )}
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
            />
          )}
        </div>
      )}

      {/* Global 1-Tap PWA Mobile Install Prompt */}
      <InstallPrompt />
    </AppContext.Provider>
  )
}
