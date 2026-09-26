import { useState, useEffect, useMemo, useRef } from 'react'
import { useApp } from '../App'
import { generateMockQuestions, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import MathRenderer, { InlineMathText } from '../components/MathRenderer'
import toast from 'react-hot-toast'
import { 
  Zap, Clock, CheckCircle, XCircle, AlertCircle, RefreshCw, 
  Bookmark, BookmarkCheck, Lock, Check, RotateCcw, ChevronLeft, 
  ChevronRight, Award, Trophy, Eye, FileDown, Layers, BookOpen, 
  BookX, CheckSquare, Sparkles, HelpCircle
} from 'lucide-react'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'
import { ShareButton } from '../components/ShareModal'
import { recordBatchMistakes } from '../utils/mistakesStore'
import { 
  calculateNtaPercentile, 
  getFullNTACBTQuestions, 
  getFallbackMockQuestions 
} from '../utils/mockQuestionsBank'
import { downloadElementAsPDF } from '../utils/pdfExport'

const SUBJECT_COLORS = {
  Physics: '#3b82f6',
  Chemistry: '#10b981',
  Mathematics: '#f59e0b',
  Biology: '#10b981',
  'General Ability (GAT)': '#f59e0b'
}

// Official NTA 5-state palette colors & labels
const NTA_STATES = {
  answered: {
    label: 'Answered',
    bg: '#10b981',
    border: '#059669',
    text: '#ffffff',
    evaluated: true,
    dot: null
  },
  not_answered: {
    label: 'Not Answered',
    bg: '#ef4444',
    border: '#dc2626',
    text: '#ffffff',
    evaluated: false,
    dot: null
  },
  not_visited: {
    label: 'Not Visited',
    bg: '#334155',
    border: '#475569',
    text: '#cbd5e1',
    evaluated: false,
    dot: null
  },
  marked_for_review: {
    label: 'Marked for Review',
    bg: '#7c3aed',
    border: '#6d28d9',
    text: '#ffffff',
    evaluated: false,
    dot: null
  },
  answered_marked_for_review: {
    label: 'Ans & Marked for Review',
    bg: '#7c3aed',
    border: '#6d28d9',
    text: '#ffffff',
    evaluated: true,
    dot: '#10b981'
  }
}

export default function MockTest() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const [step, setStep] = useState('setup') // 'setup' | 'loading' | 'test' | 'result'
  
  // Test Mode: 'cbt_full' (75 Qs / 3-hr), 'cbt_rapid' (30 Qs / 1-hr), 'custom' (Chapter Mock)
  const [testMode, setTestMode] = useState('cbt_full')
  
  const subjectsList = useMemo(() => getSubjectsForExam(selectedExam), [selectedExam])
  const [subject, setSubject] = useState(subjectsList[0] || 'Physics')
  const currentChapters = useMemo(() => getChaptersForSubject(selectedExam, subject), [selectedExam, subject])
  
  // Custom builder states
  const [chapters, setChapters] = useState([])
  const [difficulty, setDifficulty] = useState('Mixed')
  const [qType, setQType] = useState('Mixed')
  const [count, setCount] = useState(10)
  const [timeMode, setTimeMode] = useState('Timed')

  // Questions and NTA State tracking
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [questionStates, setQuestionStates] = useState({})
  const [current, setCurrent] = useState(0)
  const [activeSection, setActiveSection] = useState('Physics')
  const [timeLeft, setTimeLeft] = useState(0)
  const [showSolution, setShowSolution] = useState({})
  const [bookmarks, setBookmarks] = useState([])
  const [savingScore, setSavingScore] = useState(false)
  const [scoreSaved, setScoreSaved] = useState(false)
  const [currentTestId, setCurrentTestId] = useState(null)
  
  // Dialogs & Views
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showPaletteMobile, setShowPaletteMobile] = useState(false)
  const [resultFilter, setResultFilter] = useState('all') // 'all', 'incorrect', 'correct', 'skipped', 'marked'
  const [isExportingPdf, setIsExportingPdf] = useState(false)

  const bookmarkStorageKey = `jg_bookmarks_${selectedExam || 'jee_main'}`

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(bookmarkStorageKey) || '[]')
    setBookmarks(saved)
  }, [selectedExam, bookmarkStorageKey])

  // Sync active section when question changes
  useEffect(() => {
    if (questions[current]?.section && questions[current].section !== activeSection) {
      setActiveSection(questions[current].section)
    }
  }, [current, questions, activeSection])

  // Bookmark toggle
  const toggleBookmark = (q) => {
    let updated
    const exists = bookmarks.find(b => b.id === q.id)
    if (exists) {
      updated = bookmarks.filter(b => b.id !== q.id)
      toast.success('Removed from Bookmarks')
    } else {
      updated = [...bookmarks, { ...q, subject: q.section || subject, chapter: q.topic || chapters[0] || 'Mock Test', exam: selectedExam }]
      toast.success('Saved to Bookmarks')
    }
    setBookmarks(updated)
    localStorage.setItem(bookmarkStorageKey, JSON.stringify(updated))
  }

  const isBookmarked = (id) => !!bookmarks.find(b => b.id === id)

  // Countdown timer hook
  useEffect(() => {
    if (step !== 'test' || timeLeft <= 0 || timeMode === 'Untimed') return
    const t = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 1) { 
          clearInterval(t)
          handleSubmitTest(true)
          return 0 
        }
        return p - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [step, timeLeft, timeMode])

  const toggleChapter = (ch) => {
    setChapters(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch])
  }

  // ── START TEST HANDLER ──────────────────────────────────────
  const startTest = async () => {
    setScoreSaved(false)
    setSavingScore(false)
    setAnswers({})
    setShowSolution({})
    setCurrent(0)
    const testId = `mock_${Date.now()}`
    setCurrentTestId(testId)

    if (testMode === 'cbt_full' || testMode === 'cbt_rapid') {
      const modeKey = testMode === 'cbt_full' ? 'full' : 'rapid'
      const cbtData = getFullNTACBTQuestions(modeKey, selectedExam)
      const qs = cbtData.questions
      
      const initialStates = {}
      qs.forEach((q, i) => {
        initialStates[q.id] = i === 0 ? 'not_answered' : 'not_visited'
      })

      setQuestions(qs)
      setQuestionStates(initialStates)
      setActiveSection(qs[0]?.section || 'Physics')
      setTimeMode('Timed')
      setTimeLeft(cbtData.durationMinutes * 60)
      setStep('test')

      try {
        const localHistory = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
        const initialRecord = {
          id: testId,
          subject: 'All Subjects (Full Paper)',
          chapter: testMode === 'cbt_full' ? 'NTA CBT 3-Hr Full Paper' : 'NTA CBT 1-Hr Rapid Paper',
          score: 0,
          total: cbtData.totalMarks,
          accuracy: 0,
          status: 'In Progress',
          date: new Date().toISOString(),
          questionsCount: qs.length,
          answersCount: 0
        }
        localStorage.setItem('jg_recent_mock_tests', JSON.stringify([initialRecord, ...localHistory].slice(0, 30)))
      } catch (e) { /* ignore */ }

      toast.success(
        testMode === 'cbt_full' 
          ? '75 Questions NTA CBT Paper Loaded (3 Hours, 300 Marks)' 
          : '30 Questions Rapid CBT Paper Loaded (1 Hour, 120 Marks)'
      )
      return
    }

    // Custom Mode
    if (chapters.length === 0) { 
      toast.error('Please select at least one chapter')
      return 
    }
    if (!canQuery(plan)) { 
      toast.error('Daily limit reached! Upgrade to Pro for unlimited tests.')
      navigate('settings')
      return 
    }

    setStep('loading')
    try {
      const targetChapter = chapters.join(', ')
      const queryParam = `${targetChapter}. Exam: ${examConfig?.name}. Difficulty: ${difficulty}. Type: ${qType}`
      
      let qs = []
      try {
        const data = await generateMockQuestions(subject, queryParam, count)
        if (data?.questions?.length) {
          qs = data.questions.map((q, i) => ({ 
            ...q, 
            id: q.id || `custom_${Date.now()}_${i}`,
            section: subject,
            sectionQuestionNumber: i + 1,
            marks: 4,
            negative: -1
          }))
        }
      } catch (err) {
        console.warn('AI generation fallback to offline question bank:', err)
      }

      if (!qs.length) {
        const fb = getFallbackMockQuestions(subject, count)
        qs = fb.questions.map((q, i) => ({
          ...q,
          section: subject,
          sectionQuestionNumber: i + 1,
          marks: 4,
          negative: -1
        }))
      }

      const initialStates = {}
      qs.forEach((q, i) => {
        initialStates[q.id] = i === 0 ? 'not_answered' : 'not_visited'
      })

      setQuestions(qs)
      setQuestionStates(initialStates)
      setActiveSection(subject)
      if (timeMode === 'Timed') {
        setTimeLeft(count * 120) // 2 mins per Q
      }
      setStep('test')

      try {
        const localHistory = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
        const initialRecord = {
          id: testId,
          subject,
          chapter: targetChapter,
          score: 0,
          total: qs.length * 4,
          accuracy: 0,
          status: 'In Progress',
          date: new Date().toISOString(),
          questionsCount: qs.length,
          answersCount: 0
        }
        localStorage.setItem('jg_recent_mock_tests', JSON.stringify([initialRecord, ...localHistory].slice(0, 30)))
      } catch (e) { /* ignore */ }

      toast.success(`${qs.length} questions ready!`)
    } catch (e) { 
      toast.error('Error generating test: ' + e.message)
      setStep('setup') 
    }
  }

  // ── ANSWER & STATE HANDLERS ────────────────────────────────
  const handleSelectOption = (qId, optionVal) => {
    const q = questions.find(item => item.id === qId)
    let nextAns
    if (q?.type === 'multiple' || qType === 'Multiple Correct') {
      const cur = Array.isArray(answers[qId]) ? answers[qId] : []
      nextAns = cur.includes(optionVal) ? cur.filter(o => o !== optionVal) : [...cur, optionVal]
    } else {
      nextAns = optionVal
    }
    setAnswers(prev => ({ ...prev, [qId]: nextAns }))
  }

  const handleIntegerInput = (qId, val) => {
    setAnswers(prev => ({ ...prev, [qId]: val }))
  }

  // Question navigation helper (updates not_visited to not_answered)
  const navigateToQuestion = (targetIndex) => {
    if (targetIndex < 0 || targetIndex >= questions.length) return
    const targetQ = questions[targetIndex]
    if (targetQ && questionStates[targetQ.id] === 'not_visited') {
      setQuestionStates(prev => ({ ...prev, [targetQ.id]: 'not_answered' }))
    }
    setCurrent(targetIndex)
  }

  // NTA Action: Save & Next (Green)
  const handleSaveAndNext = () => {
    const q = questions[current]
    if (!q) return
    const currentAns = answers[q.id]
    const hasAnswer = currentAns !== undefined && currentAns !== '' && (!Array.isArray(currentAns) || currentAns.length > 0)
    
    if (!hasAnswer) {
      toast('Please select an option before Save & Next, or click Mark for Review & Next', { icon: '⚠️' })
      return
    }

    setQuestionStates(prev => ({ ...prev, [q.id]: 'answered' }))
    if (current < questions.length - 1) {
      navigateToQuestion(current + 1)
    } else {
      toast.success('You have reached the last question!')
    }
  }

  // NTA Action: Save & Mark for Review (Purple with Green indicator)
  const handleSaveAndMarkForReview = () => {
    const q = questions[current]
    if (!q) return
    const currentAns = answers[q.id]
    const hasAnswer = currentAns !== undefined && currentAns !== '' && (!Array.isArray(currentAns) || currentAns.length > 0)
    
    setQuestionStates(prev => ({
      ...prev,
      [q.id]: hasAnswer ? 'answered_marked_for_review' : 'marked_for_review'
    }))

    if (current < questions.length - 1) {
      navigateToQuestion(current + 1)
    }
  }

  // NTA Action: Clear Response
  const handleClearResponse = () => {
    const q = questions[current]
    if (!q) return
    setAnswers(prev => {
      const next = { ...prev }
      delete next[q.id]
      return next
    })
    setQuestionStates(prev => ({ ...prev, [q.id]: 'not_answered' }))
    toast('Response cleared', { icon: '🔄' })
  }

  // NTA Action: Mark for Review & Next (Purple)
  const handleMarkForReviewAndNext = () => {
    const q = questions[current]
    if (!q) return
    const currentAns = answers[q.id]
    const hasAnswer = currentAns !== undefined && currentAns !== '' && (!Array.isArray(currentAns) || currentAns.length > 0)

    setQuestionStates(prev => ({
      ...prev,
      [q.id]: hasAnswer ? 'answered_marked_for_review' : 'marked_for_review'
    }))

    if (current < questions.length - 1) {
      navigateToQuestion(current + 1)
    }
  }

  // Switch to first question of a subject section
  const handleSwitchSection = (secName) => {
    setActiveSection(secName)
    const targetIdx = questions.findIndex(q => q.section === secName)
    if (targetIdx !== -1) {
      navigateToQuestion(targetIdx)
    }
  }

  // Check if a question was answered correctly
  const isCorrect = (q) => {
    if (!q || !q.id) return null
    const state = questionStates[q.id]
    // In official NTA evaluation, only answered and answered_marked_for_review are evaluated!
    if (state !== 'answered' && state !== 'answered_marked_for_review') {
      return null
    }

    const ans = answers[q.id]
    if (ans === undefined || ans === null || ans === '') return null
    
    const type = q.type || 'single'
    if (type === 'multiple') {
      const a = Array.isArray(ans) ? [...ans].sort() : [ans]
      const c = Array.isArray(q.answer) ? [...q.answer].sort() : [q.answer]
      return JSON.stringify(a) === JSON.stringify(c)
    }
    return String(ans).trim().toUpperCase() === String(q.answer || '').trim().toUpperCase()
  }

  // Calculate score and sectional metrics
  const getScoreDetails = () => {
    let totalScored = 0
    let totalMax = 0
    const sectional = {}

    questions.forEach(q => {
      const sec = q.section || subject || 'General'
      if (!sectional[sec]) {
        sectional[sec] = { scored: 0, max: 0, correct: 0, wrong: 0, skipped: 0, total: 0 }
      }
      sectional[sec].total += 1
      sectional[sec].max += q.marks || 4
      totalMax += q.marks || 4

      const st = questionStates[q.id]
      const isEval = st === 'answered' || st === 'answered_marked_for_review'

      if (isEval) {
        const correct = isCorrect(q)
        if (correct === true) {
          totalScored += (q.marks || 4)
          sectional[sec].scored += (q.marks || 4)
          sectional[sec].correct += 1
        } else if (correct === false) {
          totalScored += (q.negative || -1)
          sectional[sec].scored += (q.negative || -1)
          sectional[sec].wrong += 1
        }
      } else {
        sectional[sec].skipped += 1
      }
    })

    return {
      scored: Math.max(0, totalScored),
      max: totalMax,
      sectional
    }
  }

  // ── SUBMIT TEST & SCORE SAVING ────────────────────────────
  const handleSubmitTest = async (auto = false) => {
    setShowSubmitModal(false)
    const { scored, max } = getScoreDetails()
    setStep('result')
    if (auto) {
      toast('⏰ Time Up! Paper submitted automatically.', { icon: '⌛' })
    } else {
      toast.success('Paper submitted successfully!')
    }
    saveScoreToDB(scored, max)
  }

  const saveScoreToDB = async (scored, max) => {
    if (scoreSaved || savingScore) return
    setSavingScore(true)
    try {
      const token = getAuthToken()
      const acc = max > 0 ? Math.round((Math.max(0, scored) / max) * 100) : 0
      const chName = testMode === 'cbt_full' 
        ? 'NTA CBT 3-Hr Full Paper' 
        : testMode === 'cbt_rapid' 
          ? 'NTA CBT 1-Hr Rapid Paper' 
          : chapters.join(', ') || 'Full Syllabus'
      const testId = currentTestId || `mock_${Date.now()}`

      // Save local history for Analytics
      try {
        const localHistory = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
        const newRecord = {
          id: testId,
          subject: testMode === 'custom' ? subject : 'All Subjects (Full Paper)',
          chapter: chName,
          score: Math.round(scored),
          total: max,
          accuracy: acc,
          status: 'Completed',
          date: new Date().toISOString(),
          questionsCount: questions.length,
          answersCount: Object.keys(answers).length
        }
        const filtered = localHistory.filter(h => h.id !== testId)
        localStorage.setItem('jg_recent_mock_tests', JSON.stringify([newRecord, ...filtered].slice(0, 30)))

        // User stats & streak
        const stats = JSON.parse(localStorage.getItem('jg_user_stats') || '{}')
        const todayStr = new Date().toISOString().split('T')[0]
        const lastActive = localStorage.getItem('jg_last_active_date')
        const newStreak = lastActive === todayStr ? (stats.streak || 1) : (stats.streak || 0) + 1
        localStorage.setItem('jg_last_active_date', todayStr)
        const updatedStats = {
          ...stats,
          streak: newStreak,
          longestStreak: Math.max(stats.longestStreak || 1, newStreak),
          mockTestsCount: (stats.mockTestsCount || 0) + 1,
          pyqsSolved: (stats.pyqsSolved || 0) + questions.length
        }
        localStorage.setItem('jg_user_stats', JSON.stringify(updatedStats))

        // Record wrong questions into Mistake Notebook
        const wrongQs = questions
          .filter(q => {
            const st = questionStates[q.id]
            const isEval = st === 'answered' || st === 'answered_marked_for_review'
            return isEval && isCorrect(q) === false
          })
          .map(q => ({
            subject: q.section || q.subject || subject || 'Physics',
            chapter: q.topic || q.chapter || chName || 'NTA CBT Test',
            questionId: String(q.id),
            question: q.question || q.question_text || '',
            options: q.options || [],
            studentAnswer: answers[q.id],
            correctAnswer: q.answer,
            solution: q.solution || '',
            source: testMode === 'cbt_full' ? 'NTA CBT 3-Hr Full Paper' : testMode === 'cbt_rapid' ? 'NTA CBT 1-Hr Rapid Paper' : `Mock Test (${chName})`
          }))

        if (wrongQs.length > 0) {
          recordBatchMistakes(wrongQs, selectedExam)
          toast.success(`🎯 ${wrongQs.length} mistake${wrongQs.length > 1 ? 's' : ''} auto-added to your Mistake Notebook!`, { duration: 4000 })
        }
      } catch (err) {
        console.warn('Local storage or mistake recording error:', err)
      }

      if (token) {
        await fetch(`${API_BASE_URL}/api/analytics/save-score`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            subject: testMode === 'custom' ? subject : 'All Subjects',
            chapter: chName,
            score: Math.round(scored),
            total: max,
            accuracy: acc
          })
        }).catch(err => console.warn('Remote analytics sync notice:', err))
      }

      setScoreSaved(true)
    } catch (e) {
      console.error('Score save error:', e)
    } finally {
      setSavingScore(false)
    }
  }

  // Handle PDF Export
  const handleExportPDF = async () => {
    setIsExportingPdf(true)
    const toastId = toast.loading('Generating CBT Scorecard PDF...')
    try {
      const fname = `${(examConfig?.shortName || 'JEE').replace(/\s+/g, '_')}_CBT_Scorecard_${new Date().toISOString().slice(0,10)}.pdf`
      await downloadElementAsPDF('cbt-result-container', fname)
      toast.success('Scorecard PDF downloaded!', { id: toastId })
    } catch (err) {
      console.error('PDF export error:', err)
      toast.error('Could not generate PDF. Please try again.', { id: toastId })
    } finally {
      setIsExportingPdf(false)
    }
  }

  // Format Timer String (HH:MM:SS)
  const formatTimer = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  // Counts of NTA question states
  const stateCounts = useMemo(() => {
    const counts = {
      answered: 0,
      not_answered: 0,
      not_visited: 0,
      marked_for_review: 0,
      answered_marked_for_review: 0
    }
    questions.forEach(q => {
      const st = questionStates[q.id] || 'not_visited'
      counts[st] = (counts[st] || 0) + 1
    })
    return counts
  }, [questions, questionStates])

  // Section-wise question state counts for submit modal
  const sectionalSummary = useMemo(() => {
    const summary = {}
    questions.forEach(q => {
      const sec = q.section || subject || 'General'
      if (!summary[sec]) {
        summary[sec] = { total: 0, answered: 0, not_answered: 0, marked_for_review: 0, answered_marked_for_review: 0, not_visited: 0 }
      }
      summary[sec].total += 1
      const st = questionStates[q.id] || 'not_visited'
      summary[sec][st] = (summary[sec][st] || 0) + 1
    })
    return summary
  }, [questions, questionStates, subject])

  // Unique sections in questions
  const testSections = useMemo(() => {
    const set = new Set()
    questions.forEach(q => {
      if (q.section) set.add(q.section)
    })
    return set.size > 0 ? Array.from(set) : [subject]
  }, [questions, subject])


  // =========================================================================
  // SCREEN 1: SETUP SCREEN
  // =========================================================================
  if (step === 'setup') {
    return (
      <div className="page-body" style={{ maxWidth: 880 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.65rem', fontWeight: 800 }}>
              📝 Computer Based Test (CBT) Simulator
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Authentic NTA testing environment with official 5-state palette, sectional timekeepers, and AIR predictor.
            </p>
          </div>
        </div>

        <QueryLimitBanner />

        {/* Mode Selector Tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          {/* Option 1: 3-Hour Full CBT */}
          <div 
            onClick={() => setTestMode('cbt_full')}
            style={{
              padding: '1.25rem', borderRadius: 14, cursor: 'pointer', transition: 'all 0.2s',
              border: `2px solid ${testMode === 'cbt_full' ? 'var(--accent)' : 'var(--border)'}`,
              background: testMode === 'cbt_full' ? 'rgba(13,148,136,0.12)' : 'var(--bg-card)',
              position: 'relative'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
              <span style={{ fontSize: '1.6rem' }}>🎓</span>
              <span style={{ 
                fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: 999,
                background: 'rgba(13,148,136,0.2)', color: 'var(--accent)'
              }}>
                OFFICIAL PATTERN
              </span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.35rem' }}>Full 3-Hour NTA Paper</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              75 Questions • 300 Marks • 180 Mins<br />
              Physics (25) + Chemistry (25) + Maths (25)
            </div>
          </div>

          {/* Option 2: 1-Hour Rapid CBT */}
          <div 
            onClick={() => setTestMode('cbt_rapid')}
            style={{
              padding: '1.25rem', borderRadius: 14, cursor: 'pointer', transition: 'all 0.2s',
              border: `2px solid ${testMode === 'cbt_rapid' ? 'var(--accent-2)' : 'var(--border)'}`,
              background: testMode === 'cbt_rapid' ? 'rgba(6,182,212,0.12)' : 'var(--bg-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
              <span style={{ fontSize: '1.6rem' }}>⚡</span>
              <span style={{ 
                fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: 999,
                background: 'rgba(6,182,212,0.2)', color: 'var(--accent-2)'
              }}>
                RAPID SPRINT
              </span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.35rem' }}>1-Hour Rapid CBT Paper</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              30 Questions • 120 Marks • 60 Mins<br />
              10 Physics + 10 Chemistry + 10 Maths
            </div>
          </div>

          {/* Option 3: Custom Chapter Mock */}
          <div 
            onClick={() => setTestMode('custom')}
            style={{
              padding: '1.25rem', borderRadius: 14, cursor: 'pointer', transition: 'all 0.2s',
              border: `2px solid ${testMode === 'custom' ? 'var(--warning)' : 'var(--border)'}`,
              background: testMode === 'custom' ? 'rgba(245,158,11,0.1)' : 'var(--bg-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
              <span style={{ fontSize: '1.6rem' }}>🛠️</span>
              <span style={{ 
                fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: 999,
                background: 'rgba(245,158,11,0.2)', color: 'var(--warning)'
              }}>
                CUSTOM CHAPTERS
              </span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.35rem' }}>Topic-Specific Mock</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Customize difficulty, chapter list, and question count (5-25 Qs).
            </div>
          </div>
        </div>

        {/* Detailed Controls Card */}
        <div className="card" style={{ padding: '2rem' }}>
          {testMode !== 'custom' ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <Sparkles size={24} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
                  <strong>NTA Computer-Based Test Engine Loaded:</strong> Instant zero-latency start with curated Section A (MCQs) and Section B (Numerical Value Questions). Auto-generates full NTA Percentile and AIR bracket.
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>TOTAL SECTIONS</div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Physics, Chemistry, Maths</div>
                </div>
                <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>MARKING SYSTEM</div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--success)' }}>+4.00 / −1.00 Marks</div>
                </div>
                <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>MISTAKE NOTEBOOK</div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--accent)' }}>Auto-Sync Enabled</div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {/* Subject Selector */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.6rem' }}>SELECT SUBJECT</label>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {subjectsList.map(s => (
                    <button key={s} onClick={() => { setSubject(s); setChapters([]) }} style={{
                      flex: 1, minWidth: 120, padding: '0.75rem', borderRadius: 12, cursor: 'pointer',
                      border: `2px solid ${subject === s ? SUBJECT_COLORS[s] || 'var(--accent)' : 'var(--border)'}`,
                      background: subject === s ? `${SUBJECT_COLORS[s] || 'var(--accent)'}20` : 'var(--bg-secondary)',
                      color: subject === s ? SUBJECT_COLORS[s] || 'var(--accent)' : 'var(--text-secondary)',
                      fontWeight: 700, transition: 'all 0.2s', fontSize: '0.9rem'
                    }}>{s}</button>
                  ))}
                </div>
              </div>

              {/* Chapter Selector */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                  SELECT CHAPTERS ({chapters.length} selected)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', maxHeight: 200, overflowY: 'auto', padding: '0.65rem', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                  {currentChapters.map(c => (
                    <button key={c} onClick={() => toggleChapter(c)} style={{
                      padding: '0.4rem 0.8rem', borderRadius: 8, fontSize: '0.8rem', cursor: 'pointer',
                      border: `1px solid ${chapters.includes(c) ? SUBJECT_COLORS[subject] || 'var(--accent)' : 'var(--border)'}`,
                      background: chapters.includes(c) ? `${SUBJECT_COLORS[subject] || 'var(--accent)'}25` : 'var(--bg-card)',
                      color: chapters.includes(c) ? SUBJECT_COLORS[subject] || 'var(--accent)' : 'var(--text-secondary)'
                    }}>{c}</button>
                  ))}
                </div>
              </div>

              {/* Difficulty & Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>DIFFICULTY</label>
                  <select className="input" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                    {['Mixed', 'Easy', 'Medium', 'Hard'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>QUESTION TYPE</label>
                  <select className="input" value={qType} onChange={e => setQType(e.target.value)}>
                    {['Mixed', 'Single Correct', 'Multiple Correct', 'Integer'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Question Count & Timed Switch */}
              <div style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block' }}>NUMBER OF QUESTIONS</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {['Timed', 'Untimed'].map(m => (
                      <button key={m} onClick={() => setTimeMode(m)} style={{
                        padding: '0.2rem 0.6rem', borderRadius: 6, fontSize: '0.7rem', fontWeight: 600,
                        background: timeMode === m ? 'var(--accent)' : 'transparent',
                        color: timeMode === m ? '#fff' : 'var(--text-muted)',
                        border: `1px solid ${timeMode === m ? 'var(--accent)' : 'var(--border)'}`
                      }}>{m}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  {[5, 10, 15, 20, 25].map(n => {
                    const isLocked = n > 5 && plan === 'free' && !user?.isAdmin
                    return (
                      <button key={n} onClick={() => {
                        if (isLocked) {
                          toast.error('Upgrade to Pro for tests larger than 5 questions')
                          navigate('settings')
                        } else {
                          setCount(n)
                        }
                      }} style={{
                        flex: 1, padding: '0.6rem', borderRadius: 10, cursor: 'pointer',
                        border: `1px solid ${count === n ? 'var(--accent)' : 'var(--border)'}`,
                        background: count === n ? 'rgba(13,148,136,0.1)' : 'transparent',
                        color: count === n ? 'var(--accent)' : (isLocked ? 'var(--text-muted)' : 'var(--text-secondary)'),
                        fontWeight: 600, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem'
                      }}>
                        {n} {isLocked && <Lock size={12} style={{ color: 'var(--warning)', opacity: 0.8 }} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          <button 
            className="btn btn-primary btn-lg" 
            style={{ width: '100%', justifyContent: 'center', fontSize: '1rem', padding: '0.85rem' }} 
            onClick={startTest}
          >
            <Zap size={18} /> Launch {testMode === 'cbt_full' ? 'Full 3-Hour NTA Paper' : testMode === 'cbt_rapid' ? '1-Hour Rapid CBT Paper' : 'Custom Mock Test'}
          </button>
        </div>
      </div>
    )
  }


  // =========================================================================
  // SCREEN 2: LOADING SCREEN
  // =========================================================================
  if (step === 'loading') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
        <div className="spinner" style={{ width: 56, height: 56, borderWidth: 4 }} />
        <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.25rem', fontWeight: 700 }}>Generating {count} High-Yield JEE Questions...</div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>AI Tutor is structuring options, LaTeX formulas, and trap solutions</div>
      </div>
    )
  }


  // =========================================================================
  // SCREEN 3: AUTHENTIC NTA CBT TEST SCREEN
  // =========================================================================
  if (step === 'test') {
    const q = questions[current] || {}
    const isInteger = q.type === 'integer'
    const isMultiple = q.type === 'multiple'
    const currentAnswer = answers[q.id]
    const currentState = questionStates[q.id] || 'not_visited'
    const isLowTime = timeMode === 'Timed' && timeLeft < 300 // under 5 mins
    const isMediumTime = timeMode === 'Timed' && timeLeft < 900 // under 15 mins

    return (
      <div className="page-body" style={{ maxWidth: 1280, padding: '0.5rem 1rem' }}>
        
        {/* Top NTA CBT Header Bar */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem',
          padding: '0.85rem 1.25rem', background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)',
          marginBottom: '1rem'
        }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🖥️</span> {examConfig?.name || 'JEE (Main)'} — Computer Based Test
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Candidate: <strong style={{ color: 'var(--text-primary)' }}>{user?.name || 'Aspirant'}</strong> | Paper 1 (B.E./B.Tech)
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {timeMode === 'Timed' && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.45rem',
                fontFamily: 'JetBrains Mono', fontWeight: 800, fontSize: '1.15rem',
                color: isLowTime ? 'var(--danger)' : isMediumTime ? 'var(--warning)' : 'var(--text-primary)',
                background: isLowTime ? 'rgba(239,68,68,0.15)' : 'var(--bg-secondary)',
                border: `1px solid ${isLowTime ? 'rgba(239,68,68,0.4)' : 'var(--border)'}`,
                padding: '0.45rem 1rem', borderRadius: 10
              }}>
                <Clock size={16} /> {formatTimer(timeLeft)}
              </div>
            )}

            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => setShowPaletteMobile(!showPaletteMobile)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Layers size={15} /> Palette ({stateCounts.answered + stateCounts.answered_marked_for_review}/{questions.length})
            </button>

            <button 
              className="btn btn-primary btn-sm" 
              onClick={() => setShowSubmitModal(true)}
              style={{ fontWeight: 700, padding: '0.5rem 1.2rem' }}
            >
              Submit Test
            </button>
          </div>
        </div>

        {/* Section Tabs (Physics / Chemistry / Mathematics) */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
          {testSections.map(sec => {
            const secQs = questions.filter(qItem => qItem.section === sec)
            const answeredInSec = secQs.filter(qItem => {
              const st = questionStates[qItem.id]
              return st === 'answered' || st === 'answered_marked_for_review'
            }).length
            const isActive = activeSection === sec

            return (
              <button 
                key={sec} 
                onClick={() => handleSwitchSection(sec)}
                style={{
                  padding: '0.65rem 1.25rem', borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s',
                  border: `1px solid ${isActive ? SUBJECT_COLORS[sec] || 'var(--accent)' : 'var(--border)'}`,
                  background: isActive ? `${SUBJECT_COLORS[sec] || 'var(--accent)'}25` : 'var(--bg-card)',
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>{sec === 'Physics' ? '⚛️' : sec === 'Chemistry' ? '🧪' : sec === 'Biology' ? '🧬' : '📐'}</span>
                <span>{sec}</span>
                <span style={{ 
                  fontSize: '0.72rem', padding: '0.15rem 0.45rem', borderRadius: 999, 
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--bg-secondary)',
                  color: isActive ? '#fff' : 'var(--text-muted)'
                }}>
                  {answeredInSec}/{secQs.length}
                </span>
              </button>
            )
          })}
        </div>

        {/* Main 2-Column Split Screen */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '1.25rem', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: Question Display & NTA Actions */}
          <div className="card" style={{ padding: '1.75rem', position: 'relative', minHeight: 480 }}>
            {/* Header info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <span style={{ 
                  padding: '0.25rem 0.75rem', borderRadius: 8, fontWeight: 800, fontSize: '0.85rem',
                  background: 'var(--accent)', color: '#fff'
                }}>
                  Question {current + 1} of {questions.length}
                </span>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {q.section || subject} • {isInteger ? 'Section B (Numerical)' : 'Section A (MCQ)'}
                </span>
                <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 6, background: 'var(--bg-secondary)', color: 'var(--success)', fontWeight: 600 }}>
                  +{q.marks || 4} / {q.negative || -1}
                </span>
              </div>

              <button 
                onClick={() => toggleBookmark(q)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked(q.id) ? 'var(--accent)' : 'var(--text-muted)' }}
                title={isBookmarked(q.id) ? "Bookmarked" : "Bookmark Question"}
              >
                {isBookmarked(q.id) ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
              </button>
            </div>

            {/* Question Text */}
            <div style={{ fontSize: '1.05rem', lineHeight: 1.8, marginBottom: '2rem', color: 'var(--text-primary)' }}>
              <InlineMathText text={q.question || q.question_text || ''} />
            </div>

            {/* Options / Integer Entry */}
            {isInteger ? (
              <div style={{ marginBottom: '2.5rem', padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: 12 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.75rem' }}>
                  Enter Numerical Value (e.g. 4, -2, 12.5):
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', maxWidth: 300, marginBottom: '1rem' }}>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="Enter answer"
                    value={currentAnswer || ''}
                    onChange={e => handleIntegerInput(q.id, e.target.value)}
                    style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center' }}
                  />
                  <button className="btn btn-secondary btn-sm" onClick={() => handleIntegerInput(q.id, '')}>Clear</button>
                </div>

                {/* Virtual on-screen NTA keypad */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.4rem', maxWidth: 260 }}>
                  {['1','2','3','4','5','6','7','8','9','0','-','.','←'].map(k => (
                    <button 
                      key={k} 
                      onClick={() => {
                        if (k === '←') {
                          handleIntegerInput(q.id, String(currentAnswer || '').slice(0, -1))
                        } else {
                          handleIntegerInput(q.id, String(currentAnswer || '') + k)
                        }
                      }}
                      style={{
                        padding: '0.45rem', borderRadius: 6, fontWeight: 700, fontSize: '0.88rem',
                        background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer',
                        color: 'var(--text-primary)'
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2.5rem' }}>
                {isMultiple && (
                  <div className="alert alert-info" style={{ fontSize: '0.78rem', padding: '0.5rem 0.85rem' }}>
                    ⚡ Multiple Choice: More than one option may be correct. Select all that apply.
                  </div>
                )}
                {q.options?.map((opt, i) => {
                  const letter = opt.match(/^[A-Da-d]/)?.[0]?.toUpperCase() || ['A', 'B', 'C', 'D'][i]
                  const cleanOpt = opt.replace(/^[A-Da-d][\.\)\:\-]\s*/, '')
                  const isSelected = isMultiple 
                    ? (Array.isArray(currentAnswer) && currentAnswer.includes(letter))
                    : currentAnswer === letter

                  return (
                    <button 
                      key={i} 
                      onClick={() => handleSelectOption(q.id, letter)}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: '0.85rem',
                        padding: '0.85rem 1.1rem', borderRadius: 12, cursor: 'pointer', textAlign: 'left', width: '100%',
                        background: isSelected ? 'rgba(13,148,136,0.18)' : 'var(--bg-secondary)',
                        border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                        color: 'var(--text-primary)', transition: 'all 0.15s', fontSize: '0.94rem', lineHeight: 1.6
                      }}
                    >
                      <div style={{
                        width: 26, height: 26, borderRadius: isMultiple ? 6 : 999, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: isSelected ? 'var(--accent)' : 'var(--bg-card)',
                        color: isSelected ? '#ffffff' : 'var(--text-muted)',
                        fontWeight: 700, fontSize: '0.82rem', marginTop: '2px'
                      }}>
                        {letter}
                      </div>
                      <div style={{ flex: 1 }}>
                        <InlineMathText text={cleanOpt} />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Official NTA Bottom Action Buttons */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem',
              borderTop: '1px solid var(--border)', paddingTop: '1.25rem'
            }}>
              {/* Left Action Buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button 
                  onClick={handleSaveAndNext}
                  style={{
                    background: '#10b981', color: '#fff', border: 'none', borderRadius: 8,
                    padding: '0.55rem 1rem', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 2px 8px rgba(16,185,129,0.3)'
                  }}
                >
                  <Check size={15} /> Save & Next
                </button>

                <button 
                  onClick={handleSaveAndMarkForReview}
                  style={{
                    background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 8,
                    padding: '0.55rem 0.9rem', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.4rem'
                  }}
                >
                  <BookmarkCheck size={15} /> Save & Mark for Review
                </button>

                <button 
                  onClick={handleClearResponse}
                  style={{
                    background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)',
                    borderRadius: 8, padding: '0.55rem 0.85rem', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.4rem'
                  }}
                >
                  <RotateCcw size={14} /> Clear Response
                </button>

                <button 
                  onClick={handleMarkForReviewAndNext}
                  style={{
                    background: 'rgba(124,58,237,0.15)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)',
                    borderRadius: 8, padding: '0.55rem 0.9rem', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.4rem'
                  }}
                >
                  <Bookmark size={14} /> Mark for Review & Next
                </button>
              </div>

              {/* Right Navigation (Previous & Next) */}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigateToQuestion(current - 1)}
                  disabled={current === 0}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigateToQuestion(current + 1)}
                  disabled={current === questions.length - 1}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Question Palette & 5-State Legend */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h4 style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Layers size={16} /> Question Palette
            </h4>

            {/* 5-State Legend */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', marginBottom: '1.25rem', padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: 10, fontSize: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ width: 18, height: 18, borderRadius: 999, background: '#10b981', color: '#fff', fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {stateCounts.answered}
                </div>
                <span>Answered</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ width: 18, height: 18, borderRadius: 999, background: '#ef4444', color: '#fff', fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {stateCounts.not_answered}
                </div>
                <span>Not Answered</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ width: 18, height: 18, borderRadius: 999, background: '#334155', color: '#cbd5e1', fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {stateCounts.not_visited}
                </div>
                <span>Not Visited</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ width: 18, height: 18, borderRadius: 999, background: '#7c3aed', color: '#fff', fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {stateCounts.marked_for_review}
                </div>
                <span>Marked Review</span>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.4rem', borderTop: '1px solid var(--border)', paddingTop: '0.4rem' }}>
                <div style={{ position: 'relative', width: 18, height: 18, borderRadius: 999, background: '#7c3aed', color: '#fff', fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {stateCounts.answered_marked_for_review}
                  <div style={{ position: 'absolute', top: -2, right: -2, width: 7, height: 7, borderRadius: 999, background: '#10b981', border: '1px solid #fff' }} />
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  Ans & Marked (*Evaluated)
                </span>
              </div>
            </div>

            {/* Questions Grid */}
            <div style={{ maxHeight: 320, overflowY: 'auto', paddingRight: '0.3rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                {activeSection} Questions ({questions.filter(qItem => (qItem.section || subject) === activeSection).length})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.4rem' }}>
                {questions.map((qItem, idx) => {
                  // If multi-subject, only display questions for activeSection unless custom
                  if (testSections.length > 1 && (qItem.section || subject) !== activeSection) {
                    return null
                  }

                  const st = questionStates[qItem.id] || 'not_visited'
                  const conf = NTA_STATES[st] || NTA_STATES.not_visited
                  const isCur = idx === current

                  return (
                    <button 
                      key={qItem.id || idx}
                      onClick={() => navigateToQuestion(idx)}
                      style={{
                        position: 'relative', height: 34, borderRadius: 8, fontWeight: 800, fontSize: '0.8rem',
                        cursor: 'pointer', border: isCur ? '2px solid #ffffff' : `1px solid ${conf.border}`,
                        background: conf.bg, color: conf.text,
                        outline: isCur ? '2px solid var(--accent)' : 'none',
                        transition: 'transform 0.1s'
                      }}
                      title={`Q${idx + 1}: ${conf.label}`}
                    >
                      {qItem.sectionQuestionNumber || (idx + 1)}
                      {conf.dot && (
                        <div style={{
                          position: 'absolute', top: 2, right: 2, width: 6, height: 6,
                          borderRadius: 999, background: conf.dot, border: '1px solid #fff'
                        }} />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Submit Action in Palette */}
            <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', justifyContent: 'center', fontWeight: 700 }}
                onClick={() => setShowSubmitModal(true)}
              >
                Submit Examination
              </button>
            </div>
          </div>
        </div>

        {/* SUBMISSION CONFIRMATION MODAL */}
        {showSubmitModal && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}>
            <div className="card" style={{ maxWidth: 650, width: '100%', padding: '2rem', border: '1px solid var(--border-bright)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                <span style={{ fontSize: '1.8rem' }}>📋</span>
                <div>
                  <h3 style={{ fontFamily: 'Space Grotesk', fontSize: '1.25rem', fontWeight: 800 }}>Submit Examination — Confirmation</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Review your paper attempt summary before final submission.</p>
                </div>
              </div>

              {/* Sectional Summary Table */}
              <div style={{ overflowX: 'auto', marginBottom: '1.5rem', borderRadius: 8, border: '1px solid var(--border)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'center' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.65rem', textAlign: 'left' }}>Section</th>
                      <th style={{ padding: '0.65rem' }}>Total</th>
                      <th style={{ padding: '0.65rem', color: '#10b981' }}>Ans (🟢)</th>
                      <th style={{ padding: '0.65rem', color: '#ef4444' }}>Not Ans (🔴)</th>
                      <th style={{ padding: '0.65rem', color: '#7c3aed' }}>Marked (🟣)</th>
                      <th style={{ padding: '0.65rem', color: '#a78bfa' }}>Ans & Marked (🟣🟢)</th>
                      <th style={{ padding: '0.65rem', color: '#94a3b8' }}>Not Visited (⚪)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(sectionalSummary).map(([sec, counts]) => (
                      <tr key={sec} style={{ borderTop: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.65rem', textAlign: 'left', fontWeight: 700 }}>{sec}</td>
                        <td style={{ padding: '0.65rem', fontWeight: 700 }}>{counts.total}</td>
                        <td style={{ padding: '0.65rem', color: '#10b981', fontWeight: 700 }}>{counts.answered}</td>
                        <td style={{ padding: '0.65rem', color: '#ef4444', fontWeight: 700 }}>{counts.not_answered}</td>
                        <td style={{ padding: '0.65rem', color: '#7c3aed' }}>{counts.marked_for_review}</td>
                        <td style={{ padding: '0.65rem', color: '#a78bfa' }}>{counts.answered_marked_for_review}</td>
                        <td style={{ padding: '0.65rem', color: '#94a3b8' }}>{counts.not_visited}</td>
                      </tr>
                    ))}
                    {/* Overall Summary Row */}
                    <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)', fontWeight: 800 }}>
                      <td style={{ padding: '0.75rem', textAlign: 'left' }}>TOTAL</td>
                      <td style={{ padding: '0.75rem' }}>{questions.length}</td>
                      <td style={{ padding: '0.75rem', color: '#10b981' }}>{stateCounts.answered}</td>
                      <td style={{ padding: '0.75rem', color: '#ef4444' }}>{stateCounts.not_answered}</td>
                      <td style={{ padding: '0.75rem', color: '#7c3aed' }}>{stateCounts.marked_for_review}</td>
                      <td style={{ padding: '0.75rem', color: '#a78bfa' }}>{stateCounts.answered_marked_for_review}</td>
                      <td style={{ padding: '0.75rem', color: '#94a3b8' }}>{stateCounts.not_visited}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* NTA Evaluation Policy Reminder */}
              <div style={{ padding: '0.75rem 1rem', background: 'rgba(13,148,136,0.1)', borderRadius: 8, border: '1px solid rgba(13,148,136,0.25)', fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                📌 <strong>NTA Evaluation Policy:</strong> Questions marked <strong>Answered (🟢)</strong> and <strong>Ans & Marked for Review (🟣🟢)</strong> will be evaluated for scoring (+4 / −1). Questions marked for review without an answer receive 0 marks.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button className="btn btn-secondary" onClick={() => setShowSubmitModal(false)}>
                  ← Return to Test
                </button>
                <button className="btn btn-primary" onClick={() => handleSubmitTest(false)} style={{ fontWeight: 800 }}>
                  Confirm & Submit Paper
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    )
  }


  // =========================================================================
  // SCREEN 4: CBT SCORECARD & DETAILED RESULT
  // =========================================================================
  const { scored, max, sectional } = getScoreDetails()
  const pct = max > 0 ? Math.round((scored / max) * 100) : 0
  const evaluatedQuestions = questions.filter(q => {
    const st = questionStates[q.id]
    return st === 'answered' || st === 'answered_marked_for_review'
  })
  const correctCount = questions.filter(q => isCorrect(q) === true).length
  const wrongCount = questions.filter(q => isCorrect(q) === false).length
  const skippedCount = questions.length - evaluatedQuestions.length

  // Calculate NTA Percentile & Rank bracket
  const ntaMetrics = calculateNtaPercentile(scored, max)

  // Filter questions for solutions review
  const filteredQuestions = questions.filter(q => {
    const res = isCorrect(q)
    const st = questionStates[q.id]
    if (resultFilter === 'incorrect') return res === false
    if (resultFilter === 'correct') return res === true
    if (resultFilter === 'skipped') return st === 'not_visited' || st === 'not_answered'
    if (resultFilter === 'marked') return st === 'marked_for_review' || st === 'answered_marked_for_review'
    return true
  })

  return (
    <div className="page-body" style={{ maxWidth: 1000 }}>
      
      {/* Outer Printable Container with Watermark */}
      <div id="cbt-result-container" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="pdf-watermark" aria-hidden="true" />

        {/* Result Hero Banner */}
        <div className="card" style={{ 
          padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '1.75rem', 
          background: 'linear-gradient(135deg, rgba(13,148,136,0.15), rgba(6,182,212,0.15))', 
          border: '1px solid rgba(13,148,136,0.4)', position: 'relative'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.4rem' }}>{pct >= 75 ? '🏆' : pct >= 50 ? '👍' : '📚'}</div>
          
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
            {examConfig?.name || 'JEE Main'} • Official CBT Scorecard
          </div>

          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.35rem' }}>
            <span className="gradient-text">{Math.round(scored)} / {max}</span>
          </h2>

          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1.5rem', maxWidth: 600, margin: '0 auto 1.5rem auto' }}>
            {pct >= 80 ? '🔥 Top 1% Percentile Contender! High Probability for Top NITs / IIT Qualifier.' 
              : pct >= 50 ? '💪 Strong baseline foundation. Eliminating negative marking will propel your percentile to 99%.' 
              : '📖 Targeted revision required. Use the AI Mistake Notebook below to master repeat traps.'}
          </div>

          {/* NTA Percentile & AIR Predictor Card */}
          <div style={{ 
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem',
            padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: 14, border: '1px solid var(--border)',
            maxWidth: 750, margin: '0 auto 1.75rem auto'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>ESTIMATED NTA PERCENTILE</div>
              <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent)' }}>
                {ntaMetrics.percentile} %ile
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>ESTIMATED ALL INDIA RANK (AIR)</div>
              <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.35rem', fontWeight: 900, color: 'var(--warning)' }}>
                {ntaMetrics.rankRange}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>ADMISSION PREDICTION</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                {ntaMetrics.tier}
              </div>
            </div>
          </div>

          {/* Quick Metrics Badges */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', maxWidth: 550, margin: '0 auto' }}>
            {[
              { l: 'Accuracy', v: `${pct}%`, c: 'var(--accent)' }, 
              { l: 'Correct (+4)', v: correctCount, c: 'var(--success)' }, 
              { l: 'Wrong (−1)', v: wrongCount, c: 'var(--danger)' }, 
              { l: 'Skipped (0)', v: skippedCount, c: 'var(--text-muted)' }
            ].map((s, i) => (
              <div key={i} style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
                <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800, color: s.c }}>{s.v}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Interactive Action Bar (Hidden in PDF export) */}
          <div className="no-pdf" style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <ShareButton 
              variant="primary"
              size="sm"
              label="Challenge a Friend"
              scoreData={{
                scored,
                total: max,
                accuracy: pct,
                subject: testMode === 'custom' ? subject : 'Full CBT Simulation',
                chapter: `${ntaMetrics.percentile} %ile (${ntaMetrics.rankRange})`
              }}
              examName={examConfig?.name}
            />

            <button 
              className="btn btn-secondary btn-sm" 
              onClick={handleExportPDF}
              disabled={isExportingPdf}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <FileDown size={15} /> {isExportingPdf ? 'Exporting PDF...' : 'Download CBT Scorecard (PDF)'}
            </button>

            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => navigate('mistakes')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <BookX size={15} style={{ color: 'var(--danger)' }} /> Mistake Notebook
            </button>

            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => navigate('analytics')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              📈 View Analytics
            </button>

            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => { setStep('setup'); setScoreSaved(false); setSavingScore(false); }}
            >
              <RefreshCw size={14} /> New Test
            </button>
          </div>

          {wrongCount > 0 && (
            <div className="no-pdf" style={{ marginTop: '1.5rem', padding: '0.85rem 1.25rem', background: 'rgba(239,68,68,0.1)', borderRadius: 10, border: '1px solid rgba(239,68,68,0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.84rem' }}>
              <BookX size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} />
              <span>
                <strong>{wrongCount} incorrect questions</strong> automatically synced to your <strong>Mistake Notebook</strong>. You can re-attempt them anytime!
              </span>
            </div>
          )}
        </div>

        {/* Sectional Performance Cards */}
        <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>📊</span> Section-Wise Scorecard Breakdown
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {Object.entries(sectional).map(([sec, stats]) => {
            const secAcc = stats.max > 0 ? Math.round((Math.max(0, stats.scored) / stats.max) * 100) : 0
            const color = SUBJECT_COLORS[sec] || 'var(--accent)'
            return (
              <div key={sec} className="card" style={{ padding: '1.35rem', borderLeft: `4px solid ${color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span>{sec === 'Physics' ? '⚛️' : sec === 'Chemistry' ? '🧪' : sec === 'Biology' ? '🧬' : '📐'}</span>
                    <span>{sec}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: 999, background: `${color}20`, color }}>
                    {secAcc}% Acc
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
                  <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 900 }}>
                    {stats.scored} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ {stats.max}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {stats.correct + stats.wrong} of {stats.total} attempted
                  </div>
                </div>

                <div className="progress-bar" style={{ height: 6, marginBottom: '0.85rem' }}>
                  <div className="progress-fill" style={{ width: `${Math.max(0, secAcc)}%`, background: color }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <span style={{ color: 'var(--success)' }}>✔ {stats.correct} Correct</span>
                  <span style={{ color: 'var(--danger)' }}>✖ {stats.wrong} Wrong</span>
                  <span>⚪ {stats.skipped} Skipped</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Detailed Solutions & Question Analysis */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>📋</span> Detailed Step-by-Step Solutions ({filteredQuestions.length})
          </h3>

          {/* Solutions Filter Tabs (no-pdf) */}
          <div className="no-pdf" style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${questions.length})` },
              { id: 'incorrect', label: `Incorrect (${wrongCount})` },
              { id: 'correct', label: `Correct (${correctCount})` },
              { id: 'skipped', label: `Skipped (${skippedCount})` },
              { id: 'marked', label: `Review (${stateCounts.marked_for_review + stateCounts.answered_marked_for_review})` }
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setResultFilter(tab.id)}
                style={{
                  padding: '0.3rem 0.7rem', borderRadius: 8, fontSize: '0.76rem', fontWeight: 600,
                  border: `1px solid ${resultFilter === tab.id ? 'var(--accent)' : 'var(--border)'}`,
                  background: resultFilter === tab.id ? 'var(--accent)' : 'var(--bg-secondary)',
                  color: resultFilter === tab.id ? '#ffffff' : 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Questions List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
          {filteredQuestions.map((q, i) => {
            if (!q) return null
            const res = isCorrect(q)
            const show = showSolution[q.id]
            const isBm = isBookmarked(q.id)
            const studentAns = answers[q.id]
            const displayAns = studentAns !== undefined && studentAns !== null && studentAns !== '' 
              ? (Array.isArray(studentAns) ? studentAns.join(', ') : String(studentAns)) 
              : 'Skipped / Unattempted'
            const correctAns = q.answer !== undefined && q.answer !== null 
              ? (Array.isArray(q.answer) ? q.answer.join(', ') : String(q.answer)) 
              : 'N/A'

            return (
              <div 
                key={q.id || i} 
                className="card" 
                style={{ 
                  padding: '1.5rem', 
                  borderLeft: `4px solid ${res === true ? 'var(--success)' : res === false ? 'var(--danger)' : 'var(--text-muted)'}`,
                  position: 'relative' 
                }}
              >
                <button 
                  className="no-pdf"
                  style={{ position: 'absolute', top: '1.4rem', right: '1.4rem', background: 'none', border: 'none', cursor: 'pointer', color: isBm ? 'var(--accent)' : 'var(--text-muted)' }}
                  onClick={() => toggleBookmark(q)}
                  title={isBm ? "Remove Bookmark" : "Save Bookmark"}
                >
                  {isBm ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                </button>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', paddingRight: '2.5rem' }}>
                  {res === true ? (
                    <CheckCircle size={20} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 3 }} />
                  ) : res === false ? (
                    <XCircle size={20} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 3 }} />
                  ) : (
                    <AlertCircle size={20} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 3 }} />
                  )}

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: 6, background: 'var(--bg-secondary)', color: 'var(--accent)' }}>
                        Q{q.sectionQuestionNumber || (i + 1)} • {q.section || subject}
                      </span>
                      {q.topic && (
                        <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: 6, background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                          {q.topic}
                        </span>
                      )}
                    </div>

                    <div style={{ fontWeight: 600, fontSize: '0.94rem', lineHeight: 1.7, marginBottom: '0.65rem' }}>
                      <InlineMathText text={q.question || q.question_text || ''} />
                    </div>

                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                      Your Attempt: <strong style={{ color: res === true ? 'var(--success)' : res === false ? 'var(--danger)' : 'var(--text-secondary)' }}>{displayAns}</strong>
                      &nbsp;|&nbsp; Correct: <strong style={{ color: 'var(--success)' }}>{correctAns}</strong>
                      &nbsp;({res === true ? '+4 Marks' : res === false ? '−1 Mark' : '0 Marks'})
                    </div>

                    <div className="no-pdf" style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem' }}>
                      <button 
                        className="btn btn-ghost btn-sm" 
                        onClick={() => setShowSolution(p => ({ ...p, [q.id]: !p[q.id] }))}
                      >
                        {show ? 'Hide' : 'Show'} Full Solution
                      </button>
                    </div>

                    {show && (
                      <div style={{ marginTop: '0.85rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent)', marginBottom: '0.35rem' }}>EXPLANATION & DERIVATION:</div>
                        <MathRenderer content={q.solution || 'No detailed solution available for this question.'} subject={q.section || subject} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Legal educational guidance disclaimer */}
        <div style={{ padding: '0.85rem 1.25rem', background: 'rgba(239,68,68,0.05)', borderRadius: 10, border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5, textAlign: 'center' }}>
          ⚠️ <strong>Educational Guidance Only:</strong> Diagnostic percentiles and AIR predictions are computer-simulated estimations calibrated to historical official NTA distribution trends. JEE Genius AI is an independent prep aid and does not guarantee official exam ranks.
        </div>
      </div>
    </div>
  )
}
