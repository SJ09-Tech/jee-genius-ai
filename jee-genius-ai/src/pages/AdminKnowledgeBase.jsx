import { useState } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AdminKnowledgeBase() {
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0])
      if (!title) setTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""))
    }
  }

  const handleUpload = async () => {
    if (!file) return toast.error('Please select a file')
    
    setUploading(true)
    setResult(null)

    const formData = new FormData()
    formData.append('document', file)
    formData.append('title', title)

    try {
      const token = localStorage.getItem('sjtech_token') || ''
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/knowledge/ingest`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}` // No Content-Type header so browser sets multipart/form-data with boundary
        },
        body: formData
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Document ingested successfully!')
        setResult(data)
        setFile(null)
        setTitle('')
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch (err) {
      console.error(err)
      toast.error('An error occurred during upload.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="page-body" style={{ maxWidth: 800 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.8rem', fontWeight: 800 }}>
          Admin <span className="gradient-text">Knowledge Base</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.4rem' }}>
          Upload PDFs or text files to train the AI. The system will extract text, generate vector embeddings, and store them for Retrieval-Augmented Generation (RAG).
        </p>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <h3 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1.1rem' }}>Upload Document</h3>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Document Title</label>
          <input 
            className="input" 
            type="text" 
            placeholder="e.g. Physics Chapter 1 Notes"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div 
          style={{ 
            border: '2px dashed var(--border)', 
            borderRadius: 'var(--radius)', 
            padding: '3rem 2rem', 
            textAlign: 'center',
            marginBottom: '1.5rem',
            background: 'rgba(255,255,255,0.02)',
            cursor: 'pointer',
            transition: 'border 0.2s'
          }}
          onClick={() => document.getElementById('file-upload').click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onDrop={(e) => {
            e.preventDefault(); e.stopPropagation();
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              setFile(e.dataTransfer.files[0]);
              if (!title) setTitle(e.dataTransfer.files[0].name.replace(/\.[^/.]+$/, ""));
            }
          }}
        >
          <input 
            id="file-upload" 
            type="file" 
            accept=".pdf,.txt" 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
          />
          <Upload size={32} style={{ color: 'var(--accent)', marginBottom: '1rem' }} />
          <h4 style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {file ? file.name : "Click or drag file to upload"}
          </h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "Supports .PDF and .TXT"}
          </p>
        </div>

        <button 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={handleUpload}
          disabled={!file || uploading}
        >
          {uploading ? (
            <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Processing & Embedding...</>
          ) : (
            <>Ingest Document</>
          )}
        </button>

        {result && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(16,185,129,0.1)', border: '1px solid var(--success)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <CheckCircle style={{ color: 'var(--success)' }} />
            <div>
              <p style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.9rem' }}>{result.message}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Total chunks embedded: {result.totalChunks}</p>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(99,102,241,0.08)', borderRadius: 'var(--radius)', border: '1px solid rgba(99,102,241,0.2)' }}>
        <h4 style={{ color: 'var(--accent)', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> Important Note
        </h4>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          This page is intended for administrators only. Once a document is ingested, it becomes immediately searchable by the AI Tutor across the platform for all students.
        </p>
      </div>
    </div>
  )
}
