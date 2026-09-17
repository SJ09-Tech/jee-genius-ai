import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { Bookmark, Trash2, PlayCircle } from 'lucide-react'
import MathRenderer, { InlineMathText } from '../components/MathRenderer'
import toast from 'react-hot-toast'

export default function Bookmarks() {
  const { navigate, selectedExam, examConfig } = useApp()
  const [bookmarks, setBookmarks] = useState([])

  const storageKey = `jg_bookmarks_${selectedExam || 'jee_main'}`

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
    setBookmarks(saved)
  }, [selectedExam, storageKey])

  const removeBookmark = (id) => {
    const updated = bookmarks.filter(b => b.id !== id)
    setBookmarks(updated)
    localStorage.setItem(storageKey, JSON.stringify(updated))
    toast.success('Bookmark removed')
  }

  const startPractice = () => {
    if (bookmarks.length === 0) {
      toast.error('No bookmarks to practice!')
      return
    }
    localStorage.setItem('jg_practice_questions', JSON.stringify(bookmarks))
    navigate('practice_bookmarks')
  }

  return (
    <div className="page-body" style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>🔖 {examConfig?.name} Saved Questions</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            Review your bookmarked {examConfig?.name} questions or practice them again.
          </p>
        </div>
        <button className="btn btn-primary" onClick={startPractice} disabled={bookmarks.length === 0}>
          <PlayCircle size={16} /> Practice Bookmarks
        </button>
      </div>

      {bookmarks.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Bookmark size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
          <div>No bookmarks yet. Save tricky questions during mock tests or practice sessions!</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {bookmarks.map((b, i) => (
            <div key={b.id || i} className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="badge" style={{ background: 'rgba(13,148,136,0.15)', color: 'var(--accent)' }}>{b.subject}</span>
                  <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{b.chapter}</span>
                  {b.difficulty && (
                    <span className="badge" style={{ 
                      background: b.difficulty === 'hard' ? 'rgba(239,68,68,0.15)' : b.difficulty === 'medium' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
                      color: b.difficulty === 'hard' ? 'var(--danger)' : b.difficulty === 'medium' ? 'var(--warning)' : 'var(--success)'
                    }}>{b.difficulty.toUpperCase()}</span>
                  )}
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => removeBookmark(b.id)} style={{ color: 'var(--danger)' }}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div style={{ fontSize: '0.98rem', lineHeight: 1.7, marginBottom: '1rem' }}>
                <InlineMathText text={b.question} />
              </div>
              {b.options && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem' }}>
                  {b.options.map((opt, idx) => (
                    <div key={idx} style={{ 
                      padding: '0.5rem 0.75rem', 
                      background: b.answer && (Array.isArray(b.answer) ? b.answer.includes(opt[0]) : opt[0] === b.answer) ? 'rgba(16,185,129,0.15)' : 'var(--bg-secondary)',
                      border: `1px solid ${b.answer && (Array.isArray(b.answer) ? b.answer.includes(opt[0]) : opt[0] === b.answer) ? 'var(--success)' : 'var(--border)'}`,
                      borderRadius: 8,
                      fontSize: '0.88rem'
                    }}>
                      <InlineMathText text={opt} />
                    </div>
                  ))}
                </div>
              )}
              {b.solution && (
                <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 8, border: '1px solid var(--border)', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Solution:</div>
                  <MathRenderer content={b.solution} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
