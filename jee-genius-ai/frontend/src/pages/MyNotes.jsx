import { useState, useEffect, useRef } from 'react'
import PremiumGate from '../components/PremiumGate'
import { Plus, Trash2, Save, FileText, Upload, CheckCircle, Brain, RefreshCw, Eye, X, Download } from 'lucide-react'
import toast from 'react-hot-toast'

const API = import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'
const token = () => localStorage.getItem('sjtech_token') || ''

export default function MyNotes() {
  const [tab, setTab] = useState('notes')
  // ── Text notes state ──
  const [notes, setNotes] = useState([])
  const [activeNote, setActiveNote] = useState(null)
  const [loadingNotes, setLoadingNotes] = useState(true)
  // ── Upload state ──
  const [uploads, setUploads] = useState([])
  const [file, setFile] = useState(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [previewFile, setPreviewFile] = useState(null)
  const fileRef = useRef()

  useEffect(() => { fetchNotes(); fetchUploads() }, [])

  const fetchNotes = async () => {
    try {
      const res = await fetch(`${API}/api/notes`, { headers: { Authorization: `Bearer ${token()}` } })
      if (res.ok) {
        const data = await res.json()
        setNotes(data)
        if (data.length > 0 && !activeNote) setActiveNote(data[0])
      }
    } catch { toast.error('Failed to load notes') }
    finally { setLoadingNotes(false) }
  }

  const fetchUploads = async () => {
    try {
      const res = await fetch(`${API}/api/notes/my-uploads`, { headers: { Authorization: `Bearer ${token()}` } })
      if (res.ok) setUploads(await res.json())
    } catch { /* silently fail */ }
  }

  const handleCreateNote = async () => {
    try {
      const res = await fetch(`${API}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ title: 'Untitled Note', content: '' })
      })
      if (res.ok) {
        const created = await res.json()
        setNotes([created, ...notes])
        setActiveNote(created)
        setTab('notes')
      }
    } catch { toast.error('Failed to create note') }
  }

  const handleSaveNote = async () => {
    if (!activeNote) return
    try {
      const res = await fetch(`${API}/api/notes/${activeNote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ title: activeNote.title, content: activeNote.content })
      })
      if (res.ok) {
        toast.success('Note saved!')
        setNotes(notes.map(n => n.id === activeNote.id ? activeNote : n))
      }
    } catch { toast.error('Failed to save note') }
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Delete this note?')) return
    try {
      const res = await fetch(`${API}/api/notes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        const updated = notes.filter(n => n.id !== id)
        setNotes(updated)
        setActiveNote(updated.length > 0 ? updated[0] : null)
        toast.success('Note deleted')
      }
    } catch { toast.error('Failed to delete') }
  }

  const handleFileChange = (e) => {
    const f = e.target.files?.[0]
    if (f) { setFile(f); if (!uploadTitle) setUploadTitle(f.name.replace(/\.[^/.]+$/, '')) }
  }

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) { setFile(f); if (!uploadTitle) setUploadTitle(f.name.replace(/\.[^/.]+$/, '')) }
  }

  const handleUpload = async () => {
    if (!file) return toast.error('Select a file first')
    if (!uploadTitle.trim()) return toast.error('Enter a title')
    setUploading(true); setUploadResult(null)
    const fd = new FormData()
    fd.append('document', file)
    fd.append('title', uploadTitle)
    try {
      const res = await fetch(`${API}/api/notes/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token()}` },
        body: fd
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Notes uploaded!')
        setUploadResult(data)
        setFile(null); setUploadTitle('')
        fetchUploads()
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch { toast.error('Network error') }
    finally { setUploading(false) }
  }

  const handleDeleteUpload = async (title) => {
    if (!window.confirm(`Delete "${title}" from your private knowledge base?`)) return
    try {
      const res = await fetch(`${API}/api/notes/my-uploads/${encodeURIComponent(title)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      const data = await res.json()
      if (res.ok) { toast.success(data.message); fetchUploads() }
      else toast.error(data.error)
    } catch { toast.error('Failed to delete') }
  }

  return (
    <PremiumGate featureName="My Notes & Chat" description="Upload your personal notes and chat with them using the AI Tutor.">
      <div className="page-body" style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.7rem', fontWeight: 800 }}>
            My <span className="gradient-text">Notes</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.3rem' }}>
            Write personal notes or upload PDFs — your AI Tutor will use them privately just for you
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleCreateNote}>
          <Plus size={15} /> New Note
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '1.5rem' }}>
        <button className={`tab ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <FileText size={14} /> Text Notes {notes.length > 0 && `(${notes.length})`}
        </button>
        <button className={`tab ${tab === 'upload' ? 'active' : ''}`} onClick={() => setTab('upload')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Upload size={14} /> Upload My PDF
        </button>
        <button className={`tab ${tab === 'library' ? 'active' : ''}`} onClick={() => { setTab('library'); fetchUploads() }} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Brain size={14} /> My PDFs {uploads.length > 0 && `(${uploads.length})`}
        </button>
      </div>

      {/* ── TAB: Text Notes ─────────────────────────────────────── */}
      {tab === 'notes' && (
        <div style={{ display: 'flex', gap: '1.5rem', height: 'calc(100vh - 240px)' }}>
          {/* Sidebar */}
          <div className="card" style={{ width: 260, display: 'flex', flexDirection: 'column', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
              Your Notes
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {loadingNotes ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '2rem' }}>Loading…</div>
              ) : notes.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '2rem' }}>
                  No notes yet.<br />
                  <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={handleCreateNote}>
                    <Plus size={13} /> Create First Note
                  </button>
                </div>
              ) : (
                notes.map(note => (
                  <div
                    key={note.id}
                    onClick={() => setActiveNote(note)}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      background: activeNote?.id === note.id ? 'rgba(13,148,136,0.12)' : 'transparent',
                      border: `1px solid ${activeNote?.id === note.id ? 'rgba(13,148,136,0.3)' : 'transparent'}`,
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '0.6rem',
                      transition: 'all 0.15s'
                    }}
                  >
                    <FileText size={14} style={{ color: activeNote?.id === note.id ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: activeNote?.id === note.id ? 'var(--text-primary)' : 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {note.title || 'Untitled'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Editor */}
          <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
            {activeNote ? (
              <>
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }} className="no-print">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={e => setActiveNote({ ...activeNote, title: e.target.value })}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '1.3rem', fontWeight: 700, outline: 'none', flex: 1 }}
                    placeholder="Note Title"
                  />
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => window.print()} title="Download PDF">
                      <Download size={15} /> PDF
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteNote(activeNote.id)} title="Delete">
                      <Trash2 size={15} style={{ color: 'var(--danger)' }} />
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={handleSaveNote}>
                      <Save size={15} /> Save
                    </button>
                  </div>
                </div>
                {/* Print Title (only visible when printing) */}
                <h1 className="print-only" style={{ display: 'none' }}>{activeNote.title}</h1>
                <textarea
                  className="print-textarea"
                  value={activeNote.content}
                  onChange={e => setActiveNote({ ...activeNote, content: e.target.value })}
                  placeholder="Start writing your notes here…"
                  style={{
                    flex: 1, padding: '1.5rem', background: 'transparent', border: 'none',
                    color: 'var(--text-secondary)', fontSize: '0.97rem', lineHeight: 1.8,
                    outline: 'none', resize: 'none', fontFamily: 'Inter, sans-serif'
                  }}
                />
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)', gap: '0.75rem' }}>
                <FileText size={48} style={{ opacity: 0.15 }} />
                <p>Select a note or create a new one</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: Upload to AI ────────────────────────────────────── */}
      {tab === 'upload' && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.75rem', padding: '1rem 1.25rem', background: 'rgba(13,148,136,0.06)', border: '1px solid rgba(13,148,136,0.2)', borderRadius: 'var(--radius)' }}>
            <Brain size={20} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.3rem' }}>How Uploading Works</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Upload your handwritten notes, class notes, or any PDF here. They will be saved privately so you can view or download them later.
                No other student can see or access your uploads.
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Note Title *
            </label>
            <input
              className="input"
              type="text"
              placeholder="e.g. My Physics Class Notes — Kinematics"
              value={uploadTitle}
              onChange={e => setUploadTitle(e.target.value)}
            />
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? 'var(--accent)' : file ? 'var(--success)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)', padding: '2.5rem 2rem', textAlign: 'center',
              marginBottom: '1.5rem', cursor: 'pointer',
              background: dragOver ? 'rgba(13,148,136,0.04)' : file ? 'rgba(16,185,129,0.04)' : 'transparent',
              transition: 'all 0.2s'
            }}
          >
            <input ref={fileRef} type="file" accept=".pdf,.txt,.doc,.docx,.ppt,.pptx" style={{ display: 'none' }} onChange={handleFileChange} />
            {file ? (
              <>
                <CheckCircle size={32} style={{ color: 'var(--success)', marginBottom: '0.75rem' }} />
                <div style={{ fontWeight: 700, marginBottom: '0.3rem' }}>{file.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB — Click to change</div>
              </>
            ) : (
              <>
                <Upload size={32} style={{ color: 'var(--accent)', marginBottom: '0.75rem' }} />
                <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>Drag & drop your notes here</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>PDF, DOCX, PPTX or TXT — up to 20 MB</div>
              </>
            )}
          </div>

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleUpload}
            disabled={!file || uploading || !uploadTitle.trim()}
          >
            {uploading
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Uploading...</>
              : <><Upload size={16} /> Upload My PDF</>}
          </button>

          {uploadResult && (
            <div className="fade-in" style={{ marginTop: '1.25rem', padding: '1rem 1.25rem', background: 'rgba(16,185,129,0.1)', border: '1px solid var(--success)', borderRadius: 'var(--radius)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <CheckCircle style={{ color: 'var(--success)', flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 700, color: 'var(--success)', fontSize: '0.9rem' }}>{uploadResult.message}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  The AI Tutor will now use this when you ask questions — privately!
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: My PDFs ───────────────────────────────────── */}
      {tab === 'library' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontWeight: 700, fontSize: '1.05rem' }}>My PDFs</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                Privately uploaded files you can view and download.
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={fetchUploads}><RefreshCw size={14} /></button>
          </div>

          {uploads.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <FileText size={48} style={{ opacity: 0.15, marginBottom: '1rem' }} />
              <p>No files uploaded yet.</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => setTab('upload')}>
                <Upload size={13} /> Upload your first note
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 180px 100px', gap: '1rem', padding: '0.6rem 1.5rem', background: 'var(--bg-secondary)', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <div>Document</div><div></div><div>Uploaded</div><div></div>
              </div>
              {uploads.map((u, i) => (
                <div
                  key={i}
                  style={{ display: 'grid', gridTemplateColumns: '1fr 120px 180px 100px', gap: '1rem', padding: '0.9rem 1.5rem', borderTop: '1px solid var(--border)', alignItems: 'center' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(139,92,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileText size={14} style={{ color: 'var(--accent-2)' }} />
                    </div>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{u.title}</span>
                  </div>
                  <div>
                    {/* Empty placeholder for now */}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setPreviewFile(u)}
                      className="btn btn-ghost btn-sm"
                      title="View"
                    >
                      <Eye size={15} />
                    </button>
                    <a
                      href={`${API}${u.fileUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                      title="Download"
                    >
                      <Download size={15} />
                    </a>
                    <button
                      onClick={() => handleDeleteUpload(u.id)}
                      style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                      title="Delete"
                    >
                      <Trash2 size={13} style={{ color: 'var(--danger)' }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* ── PDF Preview Modal ─────────────────────────────────────── */}
      {previewFile && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 9999,
          display: 'flex', flexDirection: 'column',
          backdropFilter: 'blur(5px)'
        }}>
          <div style={{ padding: '1rem 2rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{previewFile.title}</div>
            <button className="btn btn-ghost" onClick={() => setPreviewFile(null)}>
              <X size={20} /> Close
            </button>
          </div>
          <iframe 
            src={`${API}${previewFile.fileUrl}`}
            style={{ width: '100%', flex: 1, border: 'none', background: '#fff' }}
            title={previewFile.title}
          />
        </div>
      )}

    </div>
      </PremiumGate>
  )
}
