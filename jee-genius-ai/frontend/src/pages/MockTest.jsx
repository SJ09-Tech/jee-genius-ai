import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { generateMockQuestions, canQuery } from '../utils/aiCore'
import QueryLimitBanner from '../components/QueryLimitBanner'
import MathRenderer, { InlineMathText } from '../components/MathRenderer'
import toast from 'react-hot-toast'
import { Zap, Clock, CheckCircle, XCircle, AlertCircle, RefreshCw, Bookmark, BookmarkCheck, Lock } from 'lucide-react'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../utils/apiConfig'
import { ShareButton } from '../components/ShareModal'
import { recordBatchMistakes } from '../utils/mistakesStore'

const COLORS = {
  Physics: '#3b82f6',
  Chemistry: '#10b981',
  Mathematics: '#f59e0b',
  Biology: '#10b981',
  'General Ability (GAT)': '#f59e0b'
}

export default function MockTest() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const [step, setStep] = useState('setup')
  
  const subjectsList = getSubjectsForExam(selectedExam)
  const [subject, setSubject] = useState(subjectsList[0] || 'Physics')
  const currentChapters = getChaptersForSubject(selectedExam, subject)
  
  // Custom builder states
  const [chapters, setChapters] = useState([])
  const [difficulty, setDifficulty] = useState('Mixed') // Easy, Medium, Hard, Mixed
  const [qType, setQType] = useState('Mixed') // Single, Multiple, Integer, Mixed
  const [count, setCount] = useState(10)
  const [timeMode, setTimeMode] = useState('Timed') // Timed, Untimed
  const [testMode, setTestMode] = useState('Custom') // Custom, Full Paper

  // Update subject and clear chapters on exam switch
  useEffect(() => {
    const newSubs = getSubjectsForExam(selectedExam)
    setSubject(newSubs[0] || 'Physics')
    setChapters([])
  }, [selectedExam])
  
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [current, setCurrent] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [showSolution, setShowSolution] = useState({})
  const [bookmarks, setBookmarks] = useState([])
  const [savingScore, setSavingScore] = useState(false)
  const [scoreSaved, setScoreSaved] = useState(false)
  const [currentTestId, setCurrentTestId] = useState(null)

  const bookmarkStorageKey = `jg_bookmarks_${selectedExam || 'jee_main'}`

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(bookmarkStorageKey) || '[]')
    setBookmarks(saved)
  }, [selectedExam, bookmarkStorageKey])

  const toggleBookmark = (q) => {
    let updated
    const exists = bookmarks.find(b => b.id === q.id)
    if (exists) {
      updated = bookmarks.filter(b => b.id !== q.id)
      toast.success('Removed from Bookmarks')
    } else {
      updated = [...bookmarks, { ...q, subject, chapter: chapters[0] || 'Mixed', exam: selectedExam }]
      toast.success('Saved to Bookmarks')
    }
    setBookmarks(updated)
    localStorage.setItem(bookmarkStorageKey, JSON.stringify(updated))
  }

  const isBookmarked = (id) => !!bookmarks.find(b => b.id === id)

  useEffect(() => {
    if (step !== 'test' || timeLeft <= 0 || timeMode === 'Untimed') return
    const t = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 1) { 
          clearInterval(t)
          const { scored: s, max: m } = getScore()
          saveScoreToDB(s, m)
          setStep('result')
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

  const startTest = async () => {
    if (testMode === 'Custom' && chapters.length === 0) { toast.error('Select at least one chapter'); return }
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro for unlimited mock tests.'); navigate('settings'); return }
    setStep('loading')
    setScoreSaved(false)
    setSavingScore(false)
    try {
      const targetChapter = testMode === 'Full Paper' ? 'Full Syllabus' : chapters.join(', ')
      // We pass difficulty and type inside the chapter string for the AI prompt (aiCore handles this simply if we just append it)
      const queryParam = testMode === 'Full Paper' 
        ? `Full ${examConfig?.name} Syllabus for ${subject}` 
        : `${targetChapter}. Exam: ${examConfig?.name}. Difficulty: ${difficulty}. Type: ${qType}`
        
      const data = await generateMockQuestions(subject, queryParam, count)
      if (!data?.questions?.length) throw new Error('No questions generated')
      
      const qs = data.questions.map((q, i) => ({ ...q, id: q.id || `mock_q_${Date.now()}_${i}` }))
      const testId = `mock_${Date.now()}`
      setCurrentTestId(testId)
      
      setQuestions(qs)
      setAnswers({}); setCurrent(0); setShowSolution({})
      if (timeMode === 'Timed') {
        setTimeLeft(count * 120) // 2 mins per Q
      }
      setStep('test')

      // Immediately register the newly generated mock test in history so it appears in Analytics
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
        const filtered = localHistory.filter(h => h.id !== testId)
        localStorage.setItem('jg_recent_mock_tests', JSON.stringify([initialRecord, ...filtered].slice(0, 30)))
      } catch (err) {
        console.warn('Local storage initial record error:', err)
      }

      toast.success(`${qs.length} questions ready!`)
    } catch (e) { toast.error('Error: ' + e.message); setStep('setup') }
  }

  const selectAnswer = (qId, opt) => {
    let nextAnswers
    const q = questions.find(q => q.id === qId)
    if (q?.type === 'multiple' || qType === 'Multiple') {
      const cur = answers[qId] || []
      const nextArr = cur.includes(opt) ? cur.filter(o => o !== opt) : [...cur, opt]
      nextAnswers = { ...answers, [qId]: nextArr }
    } else {
      nextAnswers = { ...answers, [qId]: opt }
    }
    setAnswers(nextAnswers)

    // Keep live answer count updated in storage
    if (currentTestId) {
      try {
        const localHistory = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
        const record = localHistory.find(h => h.id === currentTestId)
        if (record) {
          record.answersCount = Object.keys(nextAnswers).filter(k => nextAnswers[k] !== undefined && nextAnswers[k] !== '' && (!Array.isArray(nextAnswers[k]) || nextAnswers[k].length > 0)).length
          localStorage.setItem('jg_recent_mock_tests', JSON.stringify(localHistory))
        }
      } catch (e) { /* ignore */ }
    }
  }

  const getScore = () => {
    let scored = 0, max = 0
    questions.forEach(q => {
      if (!q) return
      max += q.marks || 4
      const ans = answers[q.id]
      if (ans === undefined || ans === null || ans === '') return
      const correct = q.answer
      const type = q.type || (qType === 'Multiple' ? 'multiple' : qType === 'Integer' ? 'integer' : 'single')
      if (type === 'multiple') {
        const a = Array.isArray(ans) ? [...ans].sort() : [ans]
        const c = Array.isArray(correct) ? [...correct].sort() : [correct]
        if (JSON.stringify(a) === JSON.stringify(c)) scored += q.marks || 4
        else scored += q.negative || -1
      } else {
        scored += String(ans).trim().toUpperCase() === String(correct || '').trim().toUpperCase() ? (q.marks || 4) : (q.negative || -1)
      }
    })
    return { scored: Math.max(0, scored), max }
  }

  const isCorrect = (q) => {
    if (!q || !q.id) return null
    const ans = answers[q.id]
    if (ans === undefined || ans === null || ans === '') return null
    const type = q.type || (qType === 'Multiple' ? 'multiple' : qType === 'Integer' ? 'integer' : 'single')
    if (type === 'multiple') {
      const a = Array.isArray(ans) ? [...ans].sort() : [ans]
      const c = Array.isArray(q.answer) ? [...q.answer].sort() : [q.answer]
      return JSON.stringify(a) === JSON.stringify(c)
    }
    return String(ans).trim().toUpperCase() === String(q.answer || '').trim().toUpperCase()
  }

  // Save score to DB for analytics and cache locally
  const saveScoreToDB = async (scored, max) => {
    if (scoreSaved || savingScore) return
    setSavingScore(true)
    try {
      const token = getAuthToken()
      const acc = max > 0 ? Math.round((Math.max(0, scored) / max) * 100) : 0
      const chName = chapters.length > 0 ? chapters.join(', ') : 'Full Syllabus'
      const testId = currentTestId || `mock_${Date.now()}`

      // Always save to localStorage immediately so Analytics has zero-delay access
      try {
        const localHistory = JSON.parse(localStorage.getItem('jg_recent_mock_tests') || '[]')
        const newRecord = {
          id: testId,
          subject,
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

        // Immediately update persistent user stats & streak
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

        // Record all wrong questions into Mistake Notebook for targeted revision
        const wrongQs = questions
          .filter(q => q && isCorrect(q) === false)
          .map(q => ({
            subject: q.subject || subject || 'Physics',
            chapter: q.chapter || chName || 'Mock Test',
            questionId: String(q.id),
            question: q.question || q.question_text || '',
            options: q.options || [],
            studentAnswer: answers[q.id],
            correctAnswer: q.answer,
            solution: q.solution || '',
            source: `Mock Test (${chName})`
          }))
        if (wrongQs.length > 0) {
          recordBatchMistakes(wrongQs, selectedExam)
        }
      } catch (err) {
        console.warn('Local storage or mistake recording error', err)
      }

      if (token) {
        const res = await fetch(`${API_BASE_URL}/api/analytics/save-score`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            subject,
            chapter: chName,
            score: Math.round(scored),
            total: max,
            accuracy: acc
          })
        })

        if (res.ok) {
          setScoreSaved(true)
          toast.success('Mock test result saved to your Analytics!')
        }

        // Also log each answered question to pyq-attempt so chapter weak topics reflect accurately
        const attemptPromises = questions
          .filter(q => q && answers[q.id] !== undefined && answers[q.id] !== '')
          .map((q, idx) => {
            const correct = isCorrect(q)
            return fetch(`${API_BASE_URL}/api/analytics/pyq-attempt`, {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                subject: q.subject || subject || 'Physics',
                chapter: q.chapter || chName || 'Mock Test',
                questionId: String(q.id || `mock_${Date.now()}_${idx}`),
                isCorrect: correct === true,
                timeSpentSeconds: 60
              })
            }).catch(err => console.warn('Question attempt log error:', err))
          })

        await Promise.allSettled(attemptPromises)
      } else {
        setScoreSaved(true)
        toast.success('Mock test score saved locally!')
      }
    } catch (e) {
      console.error('Score save error:', e)
      toast.error('Saved locally. Could not sync with server.')
    } finally {
      setSavingScore(false)
    }
  }

  // Auto-save score to DB once when entering result screen (Top-level hook complying with Rules of Hooks)
  useEffect(() => {
    if (step === 'result' && questions.length > 0 && !scoreSaved && !savingScore) {
      const { scored: s, max: m } = getScore()
      saveScoreToDB(s, m)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, questions.length, scoreSaved, savingScore])

  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const isLow = timeMode === 'Timed' && timeLeft < 120

  // ── SETUP ──────────────────────────────────────────
  if (step === 'setup') return (
    <div className="page-body" style={{ maxWidth: 800 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📝 Mock Test Generator</h2>
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem' }}>Create hyper-personalized tests based on difficulty, chapters, and question types.</p>
      
      <QueryLimitBanner />
      
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
           {['Custom', 'Full Paper'].map(m => (
             <button key={m} onClick={() => { setTestMode(m); if(m==='Full Paper') {setCount(25); setChapters([]);} }} style={{
               flex: 1, padding: '0.75rem', borderRadius: 8, fontWeight: 700,
               border: `1px solid ${testMode === m ? 'var(--accent)' : 'var(--border)'}`,
               background: testMode === m ? 'rgba(13,148,136,0.15)' : 'transparent',
               color: testMode === m ? 'var(--accent)' : 'var(--text-secondary)'
             }}>{m}</button>
           ))}
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.6rem' }}>SELECT SUBJECT</label>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {subjectsList.map(s => (
              <button key={s} onClick={() => { setSubject(s); setChapters([]) }} style={{
                flex: 1, minWidth: 120, padding: '0.75rem', borderRadius: 12, cursor: 'pointer',
                border: `2px solid ${subject === s ? COLORS[s] || 'var(--accent)' : 'var(--border)'}`,
                background: subject === s ? `${COLORS[s] || 'var(--accent)'}20` : 'var(--bg-secondary)',
                color: subject === s ? COLORS[s] || 'var(--accent)' : 'var(--text-secondary)',
                fontWeight: 700, transition: 'all 0.2s', fontSize: '0.9rem'
              }}>{s}</button>
            ))}
          </div>
        </div>

        {testMode === 'Custom' && (
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>SELECT CHAPTERS (Multiple allowed)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', maxHeight: 220, overflowY: 'auto', padding: '0.5rem', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              {currentChapters.map(c => (
                <button key={c} onClick={() => toggleChapter(c)} style={{
                  padding: '0.4rem 0.8rem', borderRadius: 8, fontSize: '0.8rem', cursor: 'pointer',
                  border: `1px solid ${chapters.includes(c) ? COLORS[subject] || 'var(--accent)' : 'var(--border)'}`,
                  background: chapters.includes(c) ? `${COLORS[subject] || 'var(--accent)'}20` : 'var(--bg-card)',
                  color: chapters.includes(c) ? COLORS[subject] || 'var(--accent)' : 'var(--text-secondary)'
                }}>{c}</button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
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
                    toast.error('Upgrade to Pro for more than 5 questions per test!')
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
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>{timeMode === 'Timed' ? `Time: ${count * 2} min | ` : ''}Marks: +4 / −1</div>
        </div>
        <button className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }} onClick={startTest}>
          <Zap size={18} /> Start {testMode} Test
        </button>
      </div>
    </div>
  )

  // ── LOADING ─────────────────────────────────────────
  if (step === 'loading') return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
      <div className="spinner" style={{ width: 56, height: 56, borderWidth: 4 }} />
      <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.2rem', fontWeight: 700 }}>Generating {count} JEE questions...</div>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>AI is crafting <strong>{testMode === 'Full Paper' ? 'Full Syllabus' : chapters.join(', ')}</strong> questions with solutions</div>
    </div>
  )

  // ── TEST ─────────────────────────────────────────────
  if (step === 'test') {
    const q = questions[current]
    const type = q.type || (qType === 'Multiple' ? 'multiple' : qType === 'Integer' ? 'integer' : 'single')
    return (
      <div className="page-body" style={{ maxWidth: 860 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ fontWeight: 700 }}>📝 {subject} — {testMode === 'Full Paper' ? 'Full Paper' : 'Custom Test'}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{Object.keys(answers).length}/{questions.length} answered</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {timeMode === 'Timed' && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: '1rem',
                color: isLow ? 'var(--danger)' : 'var(--text-primary)',
                background: isLow ? 'rgba(239,68,68,0.1)' : 'var(--bg-card)',
                border: `1px solid ${isLow ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`,
                padding: '0.4rem 0.9rem', borderRadius: 10
              }}>
                <Clock size={15} /> {String(mins).padStart(2,'0')}:{String(secs).padStart(2,'0')}
              </div>
            )}
            <button 
              className="btn btn-primary btn-sm" 
              onClick={() => {
                const answered = Object.keys(answers).length
                if (window.confirm(`Are you ready to submit your test?\nYou answered ${answered} of ${questions.length} questions.`)) {
                  const { scored: s, max: m } = getScore()
                  saveScoreToDB(s, m)
                  setStep('result')
                }
              }}
            >
              Submit Test
            </button>
          </div>
        </div>

        <div className="progress-bar" style={{ marginBottom: '1.25rem' }}>
          <div className="progress-fill" style={{ width: `${((current+1)/questions.length)*100}%` }} />
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          {questions.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)} style={{
              width: 30, height: 30, borderRadius: 7, fontSize: '0.78rem', fontWeight: 700,
              border: 'none', cursor: 'pointer',
              background: i === current ? 'var(--accent)' : answers[questions[i].id] ? 'rgba(16,185,129,0.25)' : 'var(--bg-card)',
              color: i === current ? '#fff' : answers[questions[i].id] ? 'var(--success)' : 'var(--text-muted)',
              outline: i === current ? '2px solid var(--accent)' : 'none',
            }}>{i+1}</button>
          ))}
        </div>

        <div className="card" style={{ padding: '2rem', marginBottom: '1.25rem', position: 'relative', overflow: 'hidden' }}>
          <div className="pdf-watermark" aria-hidden="true" />
          <button 
            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked(q.id) ? 'var(--accent)' : 'var(--text-muted)' }}
            onClick={() => toggleBookmark(q)}
            title={isBookmarked(q.id) ? "Remove Bookmark" : "Save Bookmark"}
          >
            {isBookmarked(q.id) ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
          </button>
          
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
            <span className="badge badge-pro">Q{current+1}</span>
            <span style={{
              padding: '0.18rem 0.55rem', borderRadius: 999, fontSize: '0.7rem', fontWeight: 600,
              background: q.difficulty === 'hard' ? 'rgba(239,68,68,0.15)' : q.difficulty === 'medium' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
              color: q.difficulty === 'hard' ? 'var(--danger)' : q.difficulty === 'medium' ? 'var(--warning)' : 'var(--success)',
            }}>{q.difficulty?.toUpperCase() || 'MEDIUM'}</span>
            <span style={{ padding: '0.18rem 0.55rem', borderRadius: 999, fontSize: '0.7rem', background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>+{q.marks||4} / {q.negative||-1}</span>
          </div>
          <div style={{ fontSize: '1.02rem', lineHeight: 1.8, marginBottom: '1.5rem', paddingRight: '2rem', color: 'var(--text-primary)' }}>
            <InlineMathText text={q.question || q.question_text} />
          </div>

          {type === 'integer' ? (
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>Enter integer answer:</label>
              <input className="input" type="number" placeholder="Type your answer..." value={answers[q.id] || ''} onChange={e => setAnswers(p => ({ ...p, [q.id]: e.target.value }))} style={{ maxWidth: 180 }} />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {type === 'multiple' && <div className="alert alert-info" style={{ fontSize: '0.78rem', padding: '0.5rem 0.85rem' }}>⚡ Multiple correct — select all that apply</div>}
              {q.options?.map((opt, i) => {
                const letter = opt.match(/^[A-Da-d]/)?.[0]?.toUpperCase() || ['A', 'B', 'C', 'D'][i]
                const cleanOpt = opt.replace(/^[A-Da-d][\.\)\:\-]\s*/, '')
                const isSelected = type === 'multiple' ? (answers[q.id] || []).includes(letter) : answers[q.id] === letter
                return (
                  <button key={i} onClick={() => selectAnswer(q.id, letter)} style={{
                    display: 'flex', alignItems: 'flex-start', gap: '0.85rem',
                    padding: '0.85rem 1.1rem', borderRadius: 11, cursor: 'pointer', textAlign: 'left', width: '100%',
                    background: isSelected ? 'rgba(13,148,136,0.15)' : 'var(--bg-secondary)',
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                    color: 'var(--text-primary)', transition: 'all 0.18s', fontSize: '0.94rem', lineHeight: 1.6,
                  }}>
                    <div style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isSelected ? 'var(--accent)' : 'var(--bg-card)', color: isSelected ? '#fff' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.8rem', marginTop: '2px' }}>{letter}</div>
                    <div style={{ flex: 1 }}>
                      <InlineMathText text={cleanOpt} />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button className="btn btn-secondary" onClick={() => setCurrent(Math.max(0, current-1))} disabled={current === 0}>← Previous</button>
          <button className="btn btn-primary" onClick={() => setCurrent(Math.min(questions.length-1, current+1))} disabled={current === questions.length-1}>Next →</button>
        </div>
      </div>
    )
  }

  // ── RESULT ────────────────────────────────────────────
  const { scored, max } = getScore()
  const pct = max > 0 ? Math.round((scored / max) * 100) : 0
  const correct = questions.filter(q => isCorrect(q) === true).length
  const wrong = questions.filter(q => isCorrect(q) === false).length
  const skipped = questions.length - correct - wrong

  return (
    <div className="page-body" style={{ maxWidth: 860 }}>
      <div className="card" style={{ padding: '2.5rem', textAlign: 'center', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(13,148,136,0.1), rgba(6,182,212,0.1))', border: '1px solid rgba(13,148,136,0.3)' }}>
        <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{pct >= 75 ? '🏆' : pct >= 50 ? '👍' : '📚'}</div>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '2rem', fontWeight: 900, marginBottom: '0.25rem' }}>
          <span className="gradient-text">{Math.round(scored)} / {max}</span>
        </h2>
        <div style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          {pct >= 75 ? '🔥 Excellent! Strong JEE rank potential!' : pct >= 50 ? '💪 Good effort! Keep practising.' : '📖 Use AI Tutor to clear weak concepts.'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', maxWidth: 500, margin: '0 auto' }}>
          {[{ l: 'Score', v: `${pct}%`, c: 'var(--accent)' }, { l: 'Correct', v: correct, c: 'var(--success)' }, { l: 'Wrong', v: wrong, c: 'var(--danger)' }, { l: 'Skipped', v: skipped, c: 'var(--text-muted)' }].map((s, i) => (
            <div key={i}>
              <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.75rem', fontWeight: 800, color: s.c }}>{s.v}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.l}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <ShareButton 
            variant="primary"
            size="sm"
            label="Challenge a Friend"
            scoreData={{
              scored,
              total: max,
              accuracy: pct,
              subject,
              chapter: chapters.length > 0 ? chapters.join(', ') : 'Full Syllabus'
            }}
            examName={examConfig?.name}
          />
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('analytics')} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            📈 View in Analytics
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => { setStep('setup'); setScoreSaved(false); setSavingScore(false); }}>
            <RefreshCw size={14} /> New Test
          </button>
        </div>
        {savingScore && (
          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--accent)' }}>
            <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
            Syncing test results with your Analytics profile...
          </div>
        )}
        {scoreSaved && (
          <div style={{ marginTop: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--success)', background: 'rgba(16,185,129,0.1)', padding: '0.3rem 0.8rem', borderRadius: 999, fontWeight: 600 }}>
            <CheckCircle size={14} /> Result saved & reflected in Analytics
          </div>
        )}
        <div style={{ marginTop: '1.25rem', padding: '0.75rem 1rem', background: 'rgba(239,68,68,0.06)', borderRadius: 8, border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5, textAlign: 'center' }}>
          ⚠️ <strong>Educational Guidance Only:</strong> Diagnostic scores and percentiles are computer-generated simulations for practice guidance only. JEE Genius AI does not guarantee specific exam outcomes or rank achievements.
        </div>
      </div>

      <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>📋 All Solutions</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {questions.map((q, i) => {
          if (!q) return null
          const res = isCorrect(q)
          const show = showSolution[q.id]
          const isBm = isBookmarked(q.id)
          const studentAns = answers[q.id]
          const displayAns = studentAns !== undefined && studentAns !== null && studentAns !== '' 
            ? (Array.isArray(studentAns) ? studentAns.join(', ') : String(studentAns)) 
            : 'Skipped'
          const correctAns = q.answer !== undefined && q.answer !== null 
            ? (Array.isArray(q.answer) ? q.answer.join(', ') : String(q.answer)) 
            : 'N/A'

          return (
            <div key={q.id || i} className="card" style={{ padding: '1.4rem', borderLeft: `3px solid ${res === true ? 'var(--success)' : res === false ? 'var(--danger)' : 'var(--text-muted)'}`, position: 'relative' }}>
              <button 
                style={{ position: 'absolute', top: '1.4rem', right: '1.4rem', background: 'none', border: 'none', cursor: 'pointer', color: isBm ? 'var(--accent)' : 'var(--text-muted)' }}
                onClick={() => toggleBookmark(q)}
                title={isBm ? "Remove Bookmark" : "Save Bookmark"}
              >
                {isBm ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
              </button>
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', paddingRight: '2rem' }}>
                {res === true ? <CheckCircle size={17} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 3 }} /> : res === false ? <XCircle size={17} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 3 }} /> : <AlertCircle size={17} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 3 }} />}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.91rem', marginBottom: '0.3rem' }}>
                    Q{i+1}: <InlineMathText text={q.question || q.question_text || ''} />
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Your answer: <strong style={{ color: 'var(--text-primary)' }}>{displayAns}</strong>
                    &nbsp;|&nbsp; Correct: <strong style={{ color: 'var(--success)' }}>{correctAns}</strong>
                  </div>
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: '0.4rem' }} onClick={() => setShowSolution(p => ({ ...p, [q.id]: !p[q.id] }))}>
                    {show ? 'Hide' : 'Show'} Solution
                  </button>
                  {show && (
                    <div style={{ marginTop: '0.65rem', padding: '0.9rem', background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <MathRenderer content={q.solution || 'No detailed solution available for this question.'} subject={subject} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
