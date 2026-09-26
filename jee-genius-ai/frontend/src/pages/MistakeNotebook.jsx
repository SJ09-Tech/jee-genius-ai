import { useState, useEffect, useMemo } from 'react'
import { useApp } from '../App'
import {
  getMistakes,
  markMistakeMastered,
  unmarkMistakeMastered,
  removeMistake,
  clearAllMistakes,
  getMistakeStats
} from '../utils/mistakesStore'
import { getSubjectsForExam } from '../utils/chapters'
import { downloadElementAsPDF } from '../utils/pdfExport'
import MathRenderer, { InlineMathText } from '../components/MathRenderer'
import { ShareButton } from '../components/ShareModal'
import toast from 'react-hot-toast'
import {
  BookX, CheckCircle2, AlertCircle, PlayCircle,
  Download, Trash2, RotateCcw, Brain, Check,
  Filter, Sparkles, HelpCircle, ArrowRight
} from 'lucide-react'

export default function MistakeNotebook() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const subjectsList = getSubjectsForExam(selectedExam)

  const [mistakes, setMistakes] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('All')
  const [selectedChapter, setSelectedChapter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'needs_review', 'mastered'
  const [searchQuery, setSearchQuery] = useState('')
  const [activeReattempts, setActiveReattempts] = useState({}) // { [mistakeId]: selectedOption }
  const [revealedSolutions, setRevealedSolutions] = useState({}) // { [mistakeId]: boolean }

  const reloadMistakes = () => {
    const list = getMistakes(selectedExam)
    setMistakes(list)
  }

  useEffect(() => {
    reloadMistakes()
  }, [selectedExam])

  // Extract distinct chapters for the active subject filter
  const availableChapters = useMemo(() => {
    const chapters = new Set()
    mistakes.forEach(m => {
      if (selectedSubject === 'All' || m.subject === selectedSubject) {
        if (m.chapter) chapters.add(m.chapter)
      }
    })
    return Array.from(chapters)
  }, [mistakes, selectedSubject])

  // Filtered mistakes list
  const filteredMistakes = useMemo(() => {
    return mistakes.filter(m => {
      if (selectedSubject !== 'All' && m.subject !== selectedSubject) return false
      if (selectedChapter !== 'All' && m.chapter !== selectedChapter) return false
      if (statusFilter === 'needs_review' && m.mastered) return false
      if (statusFilter === 'mastered' && !m.mastered) return false
      if (searchQuery.trim()) {
        const qText = (m.question || '').toLowerCase()
        const chText = (m.chapter || '').toLowerCase()
        const query = searchQuery.toLowerCase()
        if (!qText.includes(query) && !chText.includes(query)) return false
      }
      return true
    })
  }, [mistakes, selectedSubject, selectedChapter, statusFilter, searchQuery])

  // Quick Stats
  const stats = useMemo(() => getMistakeStats(selectedExam), [mistakes, selectedExam])

  // Re-attempt selection logic
  const handleSelectReattemptOption = (m, optPrefix) => {
    setActiveReattempts(prev => ({ ...prev, [m.id]: optPrefix }))
    const correctAns = String(m.correctAnswer || '').trim().toUpperCase()
    const chosen = String(optPrefix || '').trim().toUpperCase()

    if (chosen === correctAns) {
      markMistakeMastered(m.id, selectedExam)
      reloadMistakes()
      toast.success('🎉 Correct! Concept mastered and moved to resolved!')
    } else {
      toast.error('Not quite! Check the explanation below.')
      setRevealedSolutions(prev => ({ ...prev, [m.id]: true }))
    }
  }

  const handleToggleMastered = (m) => {
    if (m.mastered) {
      unmarkMistakeMastered(m.id, selectedExam)
      toast.success('Marked as needs review')
    } else {
      markMistakeMastered(m.id, selectedExam)
      toast.success('Marked as mastered! 🎯')
    }
    reloadMistakes()
  }

  const handleRemove = (id) => {
    removeMistake(id, selectedExam)
    reloadMistakes()
    toast.success('Mistake removed from notebook')
  }

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all recorded mistakes for this exam?')) {
      clearAllMistakes(selectedExam)
      reloadMistakes()
      toast.success('Mistake notebook cleared')
    }
  }

  const handleStartPractice = () => {
    const unmastered = filteredMistakes.filter(m => !m.mastered)
    const listToPractice = unmastered.length > 0 ? unmastered : filteredMistakes

    if (listToPractice.length === 0) {
      toast.error('No mistakes available to practice!')
      return
    }

    localStorage.setItem('jg_practice_questions', JSON.stringify(listToPractice))
    navigate('practice_bookmarks')
  }

  const handleAskAITutor = (m) => {
    const prompt = `I got this ${m.subject || 'JEE'} question wrong on ${m.chapter || 'the syllabus'}:
"${m.question}"
My answer was: ${m.studentAnswer || 'N/A'}.
The correct answer is: ${m.correctAnswer || 'N/A'}.

Please explain:
1. What was the exact conceptual trap or trap option?
2. Why is ${m.correctAnswer} the correct result?
3. What is the fastest 60-second shortcut to never repeat this mistake in ${examConfig?.name}?`

    // Navigate to AI Tutor with query
    sessionStorage.setItem('jg_pending_tutor_query', prompt)
    navigate('tutor')
  }

  const downloadPDF = async () => {
    if (filteredMistakes.length === 0) {
      toast.error('No mistakes to export!')
      return
    }
    if (plan === 'free') {
      toast.error('Upgrade to Pro to export your Mistake Notebook as PDF!')
      navigate('settings')
      return
    }

    toast.success(`Exporting ${examConfig?.name} Mistake Copy PDF...`)
    await downloadElementAsPDF('mistakes-export-container', `${examConfig?.shortName || 'JEE'}_Mistake_Notebook.pdf`, {
      title: `${examConfig?.name} — Mistake Notebook`,
      subject: selectedSubject !== 'All' ? selectedSubject : 'All Subjects',
      chapter: selectedChapter !== 'All' ? selectedChapter : 'Revision'
    })
  }

  return (
    <div className="page-body" style={{ maxWidth: 1050 }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '1.75rem' }}>📓</span>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.6rem', fontWeight: 800 }}>
              {examConfig?.name} Mistake Notebook
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
            Turn your past test errors into your highest scoring concepts. Review, re-attempt, and master tricky questions.
          </p>
        </div>

        <div className="no-pdf" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <ShareButton
            title={`${examConfig?.name} Mistake Notebook`}
            text={`🎯 Tracking my test mistakes and weak traps on JEE Genius AI! Highly recommended for ${examConfig?.name} rankers:`}
            examName={examConfig?.name}
          />
          <button className="btn btn-secondary btn-sm" onClick={downloadPDF} disabled={mistakes.length === 0}>
            <Download size={14} /> Export PDF
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleStartPractice} disabled={mistakes.length === 0}>
            <PlayCircle size={15} /> Practice Errors
          </button>
        </div>
      </div>

      {/* Metrics Header Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
        <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--accent)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Errors Logged</div>
          <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent)', marginTop: '0.3rem' }}>
            {stats.total}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>From Mocks & PYQ practice</div>
        </div>

        <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--danger)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Needs Review</div>
          <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.8rem', fontWeight: 900, color: 'var(--danger)', marginTop: '0.3rem' }}>
            {stats.needsReview}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>Questions to re-solve</div>
        </div>

        <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--success)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mastered & Resolved</div>
          <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.8rem', fontWeight: 900, color: 'var(--success)', marginTop: '0.3rem' }}>
            {stats.mastered}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>Re-attempted correctly 🎉</div>
        </div>

        <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--warning)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Highest Error Frequency</div>
          <div style={{ fontFamily: 'Space Grotesk', fontSize: '1.1rem', fontWeight: 800, color: 'var(--warning)', marginTop: '0.5rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {stats.topWeakChapter}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>Primary revision target</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card no-pdf" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Top row: Subject buttons and status tabs */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            {/* Subject Selector */}
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {['All', ...subjectsList].map(s => (
                <button
                  key={s}
                  onClick={() => { setSelectedSubject(s); setSelectedChapter('All') }}
                  style={{
                    padding: '0.35rem 0.8rem',
                    borderRadius: 8,
                    fontSize: '0.8rem',
                    fontWeight: selectedSubject === s ? 700 : 500,
                    cursor: 'pointer',
                    border: `1px solid ${selectedSubject === s ? 'var(--accent)' : 'var(--border)'}`,
                    background: selectedSubject === s ? 'rgba(13, 148, 136, 0.2)' : 'var(--bg-secondary)',
                    color: selectedSubject === s ? 'var(--accent)' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Status Tabs */}
            <div style={{ display: 'flex', background: 'var(--bg-secondary)', padding: 3, borderRadius: 10, border: '1px solid var(--border)' }}>
              {[
                { id: 'all', label: `All (${mistakes.length})` },
                { id: 'needs_review', label: `Review (${stats.needsReview})` },
                { id: 'mastered', label: `Mastered (${stats.mastered})` },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setStatusFilter(t.id)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.76rem',
                    fontWeight: statusFilter === t.id ? 700 : 500,
                    borderRadius: 7,
                    border: 'none',
                    cursor: 'pointer',
                    background: statusFilter === t.id ? 'var(--accent)' : 'transparent',
                    color: statusFilter === t.id ? '#ffffff' : 'var(--text-muted)',
                    transition: 'all 0.15s'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom row: Chapter dropdown and Search */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {availableChapters.length > 0 && (
              <select
                className="input"
                value={selectedChapter}
                onChange={e => setSelectedChapter(e.target.value)}
                style={{ minWidth: 200, height: 38, fontSize: '0.84rem' }}
              >
                <option value="All">All Chapters ({availableChapters.length})</option>
                {availableChapters.map(ch => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            )}

            <input
              className="input"
              type="text"
              placeholder="Search mistakes by keyword..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ flex: 1, minWidth: 200, height: 38, fontSize: '0.84rem' }}
            />

            {mistakes.length > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleClearAll}
                style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}
                title="Clear notebook"
              >
                Clear All
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mistakes Content Area (Encapsulated for PDF Export) */}
      <div id="mistakes-export-container">
        {/* Printable Branded Header (Appears in PDF) */}
        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <img src="/logo.png" alt="Logo" style={{ width: 24, height: 24, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.15rem', color: 'var(--accent)' }}>
              {examConfig?.name || 'JEE GENIUS AI'}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>• Mistake Notebook (Error Copy)</span>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Generated: {new Date().toLocaleDateString('en-IN')}
          </div>
        </div>

        {/* Empty State */}
        {filteredMistakes.length === 0 ? (
          <div className="card" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎯</div>
            <h3 style={{ fontFamily: 'Space Grotesk', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
              {mistakes.length === 0 ? 'Your Mistake Notebook is spotless!' : 'No matching mistakes found'}
            </h3>
            <p style={{ maxWidth: 500, margin: '0 auto 1.5rem', fontSize: '0.88rem', lineHeight: 1.6 }}>
              {mistakes.length === 0
                ? 'Whenever you get a question wrong in Mock Tests or PYQ Practice, it will be automatically captured here so you can re-attempt it and eliminate your weak spots.'
                : 'Try adjusting your subject, chapter, or review status filter above.'}
            </p>
            {mistakes.length === 0 && (
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button className="btn btn-primary" onClick={() => navigate('mock')}>
                  Take a Mock Test
                </button>
                <button className="btn btn-secondary" onClick={() => navigate('practice')}>
                  Practice PYQs
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {filteredMistakes.map((m, idx) => {
              const showSolution = revealedSolutions[m.id]
              const currentReattempt = activeReattempts[m.id]
              const correctLetter = String(m.correctAnswer || '').trim().toUpperCase()

              return (
                <div
                  key={m.id || idx}
                  className="card"
                  style={{
                    padding: '1.75rem',
                    position: 'relative',
                    borderLeft: `4px solid ${m.mastered ? 'var(--success)' : 'var(--danger)'}`,
                    background: m.mastered ? 'rgba(16, 185, 129, 0.03)' : 'var(--bg-card)'
                  }}
                >
                  {/* Top Badges & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.1rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className={`badge ${m.subject === 'Physics' ? 'badge-physics' : m.subject === 'Chemistry' ? 'badge-chemistry' : 'badge-maths'}`}>
                        {m.subject}
                      </span>
                      <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                        {m.chapter}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {m.source}
                      </span>
                      {m.mastered ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                          padding: '0.15rem 0.55rem', borderRadius: 999,
                          background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)',
                          fontSize: '0.72rem', fontWeight: 700
                        }}>
                          <CheckCircle2 size={12} /> Mastered
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                          padding: '0.15rem 0.55rem', borderRadius: 999,
                          background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)',
                          fontSize: '0.72rem', fontWeight: 700
                        }}>
                          <AlertCircle size={12} /> Needs Review
                        </span>
                      )}
                    </div>

                    <div className="no-pdf" style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleToggleMastered(m)}
                        title={m.mastered ? 'Mark as needs review' : 'Mark as mastered'}
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', color: m.mastered ? 'var(--warning)' : 'var(--success)' }}
                      >
                        {m.mastered ? <RotateCcw size={13} /> : <Check size={13} />}
                        {m.mastered ? 'Re-open' : 'Mark Mastered'}
                      </button>

                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleRemove(m.id)}
                        title="Delete mistake"
                        style={{ padding: '0.35rem 0.5rem', color: 'var(--danger)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <div style={{ fontSize: '1.02rem', lineHeight: 1.75, marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                    <InlineMathText text={m.question} />
                  </div>

                  {/* Options List */}
                  {Array.isArray(m.options) && m.options.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
                      {m.options.map((opt, i) => {
                        const letter = opt.match(/^[A-Da-d]/)?.[0]?.toUpperCase() || ['A', 'B', 'C', 'D'][i]
                        const cleanOpt = opt.replace(/^[A-Da-d][\.\)\:\-]\s*/, '')
                        const isStudentWrong = String(m.studentAnswer).toUpperCase() === letter
                        const isCorrect = correctLetter === letter
                        const isReattemptSelected = currentReattempt === letter

                        let borderStyle = '1px solid var(--border)'
                        let bgStyle = 'var(--bg-secondary)'
                        let tagBadge = null

                        if (isCorrect && (showSolution || m.mastered)) {
                          borderStyle = '1px solid var(--success)'
                          bgStyle = 'rgba(16, 185, 129, 0.12)'
                          tagBadge = <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.75rem', marginLeft: 'auto' }}>✅ Correct Answer</span>
                        } else if (isStudentWrong && !m.mastered) {
                          borderStyle = '1px solid rgba(239, 68, 68, 0.5)'
                          bgStyle = 'rgba(239, 68, 68, 0.08)'
                          tagBadge = <span style={{ color: 'var(--danger)', fontWeight: 700, fontSize: '0.75rem', marginLeft: 'auto' }}>❌ Your Previous Answer</span>
                        } else if (isReattemptSelected) {
                          borderStyle = '1px solid var(--accent)'
                          bgStyle = 'rgba(13, 148, 136, 0.15)'
                        }

                        return (
                          <div
                            key={i}
                            onClick={() => !m.mastered && handleSelectReattemptOption(m, letter)}
                            style={{
                              padding: '0.75rem 1rem',
                              borderRadius: 10,
                              background: bgStyle,
                              border: borderStyle,
                              fontSize: '0.9rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              cursor: m.mastered ? 'default' : 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: 6,
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '0.75rem', fontWeight: 700,
                              color: 'var(--text-muted)'
                            }}>
                              {letter}
                            </div>
                            <div style={{ flex: 1 }}>
                              <InlineMathText text={cleanOpt} />
                            </div>
                            {tagBadge}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Re-attempt Guidance & Actions */}
                  <div className="no-pdf" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {!m.mastered ? '💡 Click any option above to re-attempt now' : '✅ Concept marked as mastered'}
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setRevealedSolutions(p => ({ ...p, [m.id]: !p[m.id] }))}
                        style={{ fontSize: '0.78rem' }}
                      >
                        {showSolution ? 'Hide Explanation' : 'View Full Solution'}
                      </button>

                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleAskAITutor(m)}
                        style={{ fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Brain size={13} style={{ color: 'var(--accent)' }} /> Explain My Trap
                      </button>
                    </div>
                  </div>

                  {/* Solution & Concept Derivation Box */}
                  {showSolution && (
                    <div style={{ marginTop: '1rem', padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Sparkles size={15} style={{ color: 'var(--accent)' }} /> Step-by-Step Concept Derivation
                      </div>
                      <MathRenderer content={m.solution || 'No detailed solution available for this question.'} subject={m.subject} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
