import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { generateYearlyPYQs } from '../utils/aiCore'
import MathRenderer, { InlineMathText } from '../components/MathRenderer'
import toast from 'react-hot-toast'
import { Brain, ChevronRight, CheckCircle, XCircle, ArrowRight, BookOpen, Bookmark, BookmarkCheck, Lock } from 'lucide-react'
import { getSubjectsForExam } from '../utils/chapters'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'
import { recordMistake } from '../utils/mistakesStore'

export default function PracticeWindow() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const subjectsList = getSubjectsForExam(selectedExam)
  const [subject, setSubject] = useState(subjectsList[0] || 'Physics')
  const [year, setYear] = useState(2024)
  const [loading, setLoading] = useState(false)
  const [questions, setQuestions] = useState(null)
  
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState(null)
  const [showSolution, setShowSolution] = useState(false)
  const [score, setScore] = useState({ correct: 0, incorrect: 0 })
  const [bookmarks, setBookmarks] = useState([])

  useEffect(() => {
    const newSubs = getSubjectsForExam(selectedExam)
    setSubject(newSubs[0] || 'Physics')
    setQuestions(null)
  }, [selectedExam])

  const bookmarkStorageKey = `jg_bookmarks_${selectedExam || 'jee_main'}`

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(bookmarkStorageKey) || '[]')
    setBookmarks(saved)
  }, [selectedExam, bookmarkStorageKey])

  useEffect(() => {
    const customQs = localStorage.getItem('jg_practice_questions')
    if (customQs) {
      try {
        const parsed = JSON.parse(customQs)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed)
          setCurrentIndex(0)
          setSelectedOption(null)
          setShowSolution(false)
          localStorage.removeItem('jg_practice_questions')
        }
      } catch (e) {
        console.warn('Failed to parse custom practice questions', e)
      }
    }
  }, [])

  const toggleBookmark = (q) => {
    let updated
    const exists = bookmarks.find(b => b.id === q.id)
    if (exists) {
      updated = bookmarks.filter(b => b.id !== q.id)
      toast.success('Removed from Bookmarks')
    } else {
      updated = [...bookmarks, { ...q, subject, chapter: `${examConfig?.shortName} PYQ Practice`, exam: selectedExam }]
      toast.success('Saved to Bookmarks')
    }
    setBookmarks(updated)
    localStorage.setItem(bookmarkStorageKey, JSON.stringify(updated))
  }

  const isBookmarked = (id) => !!bookmarks.find(b => b.id === id)

  const subjectColors = {
    Physics: 'var(--physics)',
    Chemistry: 'var(--chemistry)',
    Mathematics: 'var(--maths)',
    Biology: '#10b981',
    'General Ability (GAT)': '#f59e0b'
  }

  const subjects = subjectsList.map(s => ({
    name: s,
    color: subjectColors[s] || 'var(--accent)'
  }))

  const handleStartPractice = async () => {
    try {
      setLoading(true)
      const data = await generateYearlyPYQs(subject, year, selectedExam)
      if (!data?.questions?.length) {
        throw new Error('No questions available for this selection')
      }
      setQuestions(data.questions)
      setCurrentIndex(0)
      setSelectedOption(null)
      setShowSolution(false)
      setScore({ correct: 0, incorrect: 0 })
      toast.success(`Loaded ${data.questions.length} ${examConfig?.name} PYQs for ${year}`)
    } catch (err) {
      toast.error(err.message || 'Failed to load PYQs. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleOptionSelect = async (optionPrefix) => {
    if (showSolution) return // Already answered
    
    setSelectedOption(optionPrefix)
    setShowSolution(true)
    
    const isCorrect = optionPrefix === questions[currentIndex].answer
    
    if (isCorrect) {
      setScore(s => ({ ...s, correct: s.correct + 1 }))
    } else {
      setScore(s => ({ ...s, incorrect: s.incorrect + 1 }))
      // Log to Mistake Notebook
      try {
        recordMistake({
          exam: selectedExam,
          subject,
          chapter: questions[currentIndex]?.chapter || `PYQ ${year}`,
          questionId: questions[currentIndex]?.id || `pyq_${subject}_${year}_${currentIndex}`,
          question: questions[currentIndex]?.question || questions[currentIndex]?.question_text || '',
          options: questions[currentIndex]?.options || [],
          studentAnswer: optionPrefix,
          correctAnswer: questions[currentIndex]?.answer,
          solution: questions[currentIndex]?.solution || '',
          source: `${examConfig?.shortName || 'JEE'} PYQ Practice (${year})`
        })
      } catch (err) {
        console.warn('Failed to record mistake in practice window', err)
      }
    }

    // Immediately update persistent user stats & streak
    try {
      const stats = JSON.parse(localStorage.getItem('jg_user_stats') || '{}')
      const todayStr = new Date().toISOString().split('T')[0]
      const lastActive = localStorage.getItem('jg_last_active_date')
      const newStreak = lastActive === todayStr ? (stats.streak || 1) : (stats.streak || 0) + 1
      localStorage.setItem('jg_last_active_date', todayStr)
      const updatedStats = {
        ...stats,
        streak: newStreak,
        longestStreak: Math.max(stats.longestStreak || 1, newStreak),
        pyqsSolved: (stats.pyqsSolved || 0) + 1
      }
      localStorage.setItem('jg_user_stats', JSON.stringify(updatedStats))
    } catch (e) {}

    // Save attempt to backend
    try {
      const token = getAuthToken()
      if (token) {
        await fetch(`${API_BASE_URL}/api/analytics/pyq-attempt`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            subject,
            chapter: questions[currentIndex]?.chapter || `PYQ ${year}`,
            year: year.toString(),
            questionId: questions[currentIndex]?.id || `pyq_${subject}_${year}_${currentIndex}`,
            isCorrect,
            timeSpentSeconds: 30
          })
        })
      }
    } catch (err) {
      console.error('Failed to log attempt', err)
    }
  }

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(c => c + 1)
      setSelectedOption(null)
      setShowSolution(false)
    }
  }

  if (questions) {
    const q = questions[currentIndex]
    const isFinished = currentIndex === questions.length - 1 && showSolution

    return (
      <div className="page-body" style={{ maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{examConfig?.name || 'JEE Main'} {year}</div>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>
              {subject} <span className="gradient-text">PYQ Practice</span>
            </h2>
          </div>
          <button className="btn btn-ghost" onClick={() => setQuestions(null)}>
            ← Exit Session
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '0.9rem', fontWeight: 600 }}>
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span style={{ color: 'var(--success)' }}>Score: +{score.correct * 4} / -{score.incorrect}</span>
        </div>

        <div className="card" style={{ padding: '2rem', marginBottom: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          <div className="pdf-watermark" aria-hidden="true" />
          <button 
            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked(q.id || q.question) ? 'var(--accent)' : 'var(--text-muted)' }}
            onClick={() => toggleBookmark({ ...q, id: q.id || q.question })}
            title={isBookmarked(q.id || q.question) ? "Remove Bookmark" : "Save Bookmark"}
          >
            {isBookmarked(q.id || q.question) ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
          </button>
          <div style={{ fontSize: '1.05rem', lineHeight: 1.7, marginBottom: '1.75rem' }}>
            <InlineMathText text={q.question || q.question_text} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {q.options.map((opt, i) => {
              const optLetter = opt.match(/^[A-Da-d]/)?.[0]?.toUpperCase() || ['A', 'B', 'C', 'D'][i]
              const cleanOpt = opt.replace(/^[A-Da-d][\.\)\:\-]\s*/, '')
              const isSelected = selectedOption === optLetter
              const isCorrectAnswer = q.answer === optLetter
              
              let borderCol = 'var(--border)'
              let bgCol = 'transparent'
              
              if (showSolution) {
                if (isCorrectAnswer) {
                  borderCol = 'var(--success)'
                  bgCol = 'rgba(16,185,129,0.1)'
                } else if (isSelected && !isCorrectAnswer) {
                  borderCol = 'var(--danger)'
                  bgCol = 'rgba(239,68,68,0.1)'
                }
              } else if (isSelected) {
                borderCol = 'var(--accent)'
                bgCol = 'rgba(99,102,241,0.1)'
              }

              return (
                <button
                  key={i}
                  onClick={() => handleOptionSelect(optLetter)}
                  disabled={showSolution}
                  style={{
                    padding: '1rem 1.25rem',
                    background: bgCol,
                    border: `1px solid ${borderCol}`,
                    borderRadius: 'var(--radius)',
                    textAlign: 'left',
                    cursor: showSolution ? 'default' : 'pointer',
                    transition: 'all 0.2s',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1 }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.85rem' }}>{optLetter}.</span>
                    <span style={{ flex: 1 }}><InlineMathText text={cleanOpt} /></span>
                  </span>
                  {showSolution && isCorrectAnswer && <CheckCircle size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />}
                  {showSolution && isSelected && !isCorrectAnswer && <XCircle size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} />}
                </button>
              )
            })}
          </div>
        </div>

        {showSolution && (
          <div className="card fade-in" style={{ padding: '1.5rem', background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.2)', position: 'relative', overflow: 'hidden' }}>
            <h4 style={{ fontWeight: 700, marginBottom: '0.75rem', color: 'var(--accent-2)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Brain size={18} /> Detailed Solution
            </h4>
            
            {user?.plan === 'free' && !user?.isAdmin ? (
              <>
                <div style={{ fontSize: '0.95rem', lineHeight: 1.6, color: 'var(--text-primary)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  The correct answer is {q.answer}.
                </div>
                <div style={{ position: 'relative' }}>
                  <div style={{ fontSize: '0.95rem', lineHeight: 1.6, color: 'var(--text-secondary)', filter: 'blur(5px)', userSelect: 'none', opacity: 0.6 }}>
                    {q.solution.substring(0, 300)}... (Detailed step-by-step math and physics formulas are hidden)
                  </div>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '100%', textAlign: 'center' }}>
                    <button className="btn btn-primary" onClick={() => navigate('settings')} style={{ margin: '0 auto', boxShadow: '0 4px 15px rgba(13,148,136,0.3)' }}>
                      <Lock size={16} /> Unlock Full Solution
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                <MathRenderer content={q.solution} subject={subject} />
              </div>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', position: 'relative', zIndex: 10 }}>
              {isFinished ? (
                <button className="btn btn-primary" onClick={() => setQuestions(null)}>
                  Finish Session <CheckCircle size={16} />
                </button>
              ) : (
                <button className="btn btn-primary" onClick={handleNext}>
                  Next Question <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page-body" style={{ maxWidth: 800 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.8rem', fontWeight: 800 }}>
          {examConfig?.shortName} <span className="gradient-text">Live PYQ Exam Practice</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.4rem' }}>
          Simulate real {examConfig?.name} conditions. Practice authentic past year questions (2015-2026) with instant AI evaluation.
        </p>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <h3 style={{ fontWeight: 700, marginBottom: '1.25rem', fontSize: '1.1rem' }}>1. Select Subject</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem', marginBottom: '2rem' }}>
          {subjects.map(s => (
            <button
              key={s.name}
              onClick={() => setSubject(s.name)}
              style={{
                padding: '1rem 0.85rem',
                background: subject === s.name ? `${s.color}20` : 'var(--bg-card)',
                border: `1px solid ${subject === s.name ? s.color : 'var(--border)'}`,
                borderRadius: 'var(--radius)',
                color: subject === s.name ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {s.name}
            </button>
          ))}
        </div>

        <h3 style={{ fontWeight: 700, marginBottom: '1.25rem', fontSize: '1.1rem' }}>2. Select Exam Year</h3>
        <div style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent)' }}>{year}</span>
          </div>
          <input 
            type="range" 
            min="2015" 
            max="2026" 
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--accent)' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            <span>2015</span>
            <span>2026</span>
          </div>
        </div>

        <button 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={handleStartPractice}
          disabled={loading}
        >
          {loading ? (
            <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Generating PYQs...</>
          ) : (
            <>Start Practice Session <ChevronRight size={18} /></>
          )}
        </button>
      </div>
      
      <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(245,158,11,0.08)', borderRadius: 'var(--radius)', border: '1px solid rgba(245,158,11,0.2)' }}>
        <h4 style={{ color: 'var(--warning)', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BookOpen size={16} /> How it works
        </h4>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          The Practice Window dynamically fetches 5 highly accurate Previous Year Questions from the selected year. After you select an option, the correct answer and a detailed AI-generated solution will be revealed immediately. Your performance is tracked in your Dashboard!
        </p>
      </div>
    </div>
  )
}
