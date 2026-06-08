import { useState, useEffect } from 'react'
import { Plus, Trash2, Save, FileText } from 'lucide-react'
import toast from 'react-hot-toast'

export default function MyNotes() {
  const [notes, setNotes] = useState([])
  const [activeNote, setActiveNote] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNotes()
  }, [])

  const fetchNotes = async () => {
    try {
      const token = localStorage.getItem('sjtech_token') || ''
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setNotes(data)
        if (data.length > 0 && !activeNote) {
          setActiveNote(data[0])
        }
      }
    } catch (err) {
      console.error(err)
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateNote = async () => {
    const newNote = { title: 'Untitled Note', content: '' }
    try {
      const token = localStorage.getItem('sjtech_token') || ''
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newNote)
      })
      if (res.ok) {
        const created = await res.json()
        setNotes([created, ...notes])
        setActiveNote(created)
      }
    } catch (err) {
      toast.error('Failed to create note')
    }
  }

  const handleSaveNote = async () => {
    if (!activeNote) return
    try {
      const token = localStorage.getItem('sjtech_token') || ''
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notes/${activeNote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: activeNote.title, content: activeNote.content })
      })
      if (res.ok) {
        toast.success('Note saved!')
        setNotes(notes.map(n => n.id === activeNote.id ? activeNote : n))
      }
    } catch (err) {
      toast.error('Failed to save note')
    }
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return
    try {
      const token = localStorage.getItem('sjtech_token') || ''
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notes/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        toast.success('Note deleted')
        const updated = notes.filter(n => n.id !== id)
        setNotes(updated)
        if (activeNote?.id === id) {
          setActiveNote(updated.length > 0 ? updated[0] : null)
        }
      }
    } catch (err) {
      toast.error('Failed to delete note')
    }
  }

  return (
    <div className="page-body" style={{ maxWidth: 1200, display: 'flex', gap: '1.5rem', height: 'calc(100vh - 120px)' }}>
      
      {/* Sidebar List */}
      <div className="card" style={{ width: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>My Notes</h3>
          <button className="btn btn-primary btn-sm" onClick={handleCreateNote}>
            <Plus size={16} /> New
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', marginTop: '2rem' }}>Loading notes...</div>
          ) : notes.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', marginTop: '2rem' }}>No notes yet. Create one!</div>
          ) : (
            notes.map(note => (
              <div 
                key={note.id}
                onClick={() => setActiveNote(note)}
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius)',
                  background: activeNote?.id === note.id ? 'var(--bg-secondary)' : 'transparent',
                  border: `1px solid ${activeNote?.id === note.id ? 'var(--border)' : 'transparent'}`,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  transition: 'all 0.2s'
                }}
              >
                <FileText size={16} style={{ color: activeNote?.id === note.id ? 'var(--accent)' : 'var(--text-muted)' }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: activeNote?.id === note.id ? 'var(--text-primary)' : 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {note.title || 'Untitled Note'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor Area */}
      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0' }}>
        {activeNote ? (
          <>
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <input 
                type="text" 
                value={activeNote.title}
                onChange={(e) => setActiveNote({ ...activeNote, title: e.target.value })}
                style={{ 
                  background: 'transparent', border: 'none', color: 'var(--text-primary)', 
                  fontSize: '1.4rem', fontWeight: 700, outline: 'none', width: '100%' 
                }}
                placeholder="Note Title"
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-ghost" onClick={() => handleDeleteNote(activeNote.id)} title="Delete Note">
                  <Trash2 size={18} style={{ color: 'var(--danger)' }} />
                </button>
                <button className="btn btn-secondary" onClick={handleSaveNote}>
                  <Save size={18} /> Save
                </button>
              </div>
            </div>
            <textarea
              value={activeNote.content}
              onChange={(e) => setActiveNote({ ...activeNote, content: e.target.value })}
              placeholder="Start typing your notes here..."
              style={{
                flex: 1, padding: '1.5rem', background: 'transparent', border: 'none',
                color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6,
                outline: 'none', resize: 'none', fontFamily: 'Inter, sans-serif'
              }}
            />
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)' }}>
            <FileText size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
            <p>Select a note or create a new one to start writing.</p>
          </div>
        )}
      </div>
    </div>
  )
}
