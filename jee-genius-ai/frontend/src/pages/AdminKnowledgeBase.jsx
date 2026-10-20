import { useState, useEffect, useRef } from 'react'
import {
  Upload, FileText, Trash2, CheckCircle, AlertCircle,
  Users, Database, Zap, TrendingUp, RefreshCw,
  BookOpen, Server, ShieldCheck, ChevronRight, MessageSquare, Send, Crown
} from 'lucide-react'
import toast from 'react-hot-toast'

import { API_BASE_URL as API, getAuthToken as token } from '../utils/apiConfig'

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={16} style={{ color }} />
        </div>
        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{label}</span>
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Space Grotesk', color: 'var(--text-primary)' }}>{value}</div>
      {sub && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sub}</div>}
    </div>
  )
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('upload')
  const [stats, setStats] = useState({ totalUsers: 0, totalQueries: 0, cacheHits: 0, documentChunks: 0 })
  const [documents, setDocuments] = useState([])
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [isPremium, setIsPremium] = useState(false)
  const fileRef = useRef()

  const [marketResources, setMarketResources] = useState([])
  const [marketTitle, setMarketTitle] = useState('')
  const [marketFile, setMarketFile] = useState(null)
  const [marketIsFree, setMarketIsFree] = useState(true)
  const [marketPrice, setMarketPrice] = useState(0)
  const [marketIsDownloadable, setMarketIsDownloadable] = useState(true)
  const marketFileRef = useRef()
  
  // System / Feedback states
  const [feedback, setFeedback] = useState([])
  const [loadingFeedback, setLoadingFeedback] = useState(false)
  const [notifTitle, setNotifTitle] = useState('')
  const [notifMessage, setNotifMessage] = useState('')
  const [broadcasting, setBroadcasting] = useState(false)

  // Users state
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  // Plan Modification Modal state
  const [planModal, setPlanModal] = useState({
    isOpen: false,
    user: null,
    targetPlan: 'free',
    loading: false
  })

  useEffect(() => { fetchStats(); fetchDocuments(); fetchMarketResources(); fetchUsers(); }, [])

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API}/api/analytics/admin/stats`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) setStats(await res.json())
    } catch (e) { /* silently fail */ }
  }

  const fetchFeedback = async () => {
    setLoadingFeedback(true)
    try {
      const res = await fetch(`${API}/api/system/feedback`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) setFeedback(await res.json())
    } catch (e) { /* silent */ } finally { setLoadingFeedback(false) }
  }

  const fetchDocuments = async () => {
    setLoadingDocs(true)
    try {
      const res = await fetch(`${API}/api/knowledge/documents`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) setDocuments(await res.json())
    } catch (e) { /* silently fail */ } finally { setLoadingDocs(false) }
  }

  const fetchMarketResources = async () => {
    try {
      const res = await fetch(`${API}/api/marketplace`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) setMarketResources(await res.json())
    } catch (e) { /* silently fail */ }
  }

  const fetchUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await fetch(`${API}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        const data = await res.json()
        setUsers(Array.isArray(data) ? data : (data.users || []))
      }
    } catch (e) { /* silently fail */ } finally { setLoadingUsers(false) }
  }

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete user ${userName}?`)) return
    
    try {
      const res = await fetch(`${API}/api/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        toast.success('User removed successfully')
        setUsers(prev => (Array.isArray(prev) ? prev.filter(u => u.id !== userId) : []))
        fetchStats()
      } else {
        const data = await res.json()
        toast.error(data.detail || data.error || 'Failed to remove user')
      }
    } catch (e) {
      toast.error('Network error')
    }
  }

  const handleOpenPlanModal = (targetUser, newPlan) => {
    setPlanModal({
      isOpen: true,
      user: targetUser,
      targetPlan: newPlan,
      loading: false
    })
  }

  const handleConfirmPlanChange = async () => {
    if (!planModal.user) return
    setPlanModal(prev => ({ ...prev, loading: true }))
    try {
      const res = await fetch(`${API}/api/auth/users/${planModal.user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`
        },
        body: JSON.stringify({ plan: planModal.targetPlan })
      })

      if (res.ok) {
        const planLabels = {
          annual: 'Premium 1 Year Access',
          pro: 'Pro (Monthly Paid)',
          free: 'Free Tier'
        }
        const planName = planLabels[planModal.targetPlan] || planModal.targetPlan.toUpperCase()
        toast.success(`Plan updated to ${planName} for ${planModal.user.name || planModal.user.email}!`)
        setUsers(prev => (Array.isArray(prev) ? prev.map(u => u.id === planModal.user.id ? { ...u, plan: planModal.targetPlan } : u) : []))
        fetchStats()
        setPlanModal({ isOpen: false, user: null, targetPlan: 'free', loading: false })
      } else {
        const err = await res.json()
        toast.error(err.detail || err.message || 'Failed to update user plan')
        setPlanModal(prev => ({ ...prev, loading: false }))
      }
    } catch (e) {
      toast.error('Network error while updating user plan')
      setPlanModal(prev => ({ ...prev, loading: false }))
    }
  }

  const handleResolveFeedback = async (id) => {
    try {
      const res = await fetch(`${API}/api/system/feedback/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        toast.success('Feedback resolved/deleted')
        setFeedback(feedback.filter(f => f.id !== id))
      }
    } catch (e) { toast.error('Error resolving feedback') }
  }

  const handleBroadcast = async () => {
    if (!notifTitle || !notifMessage) return toast.error('Title and message are required')
    setBroadcasting(true)
    try {
      const res = await fetch(`${API}/api/system/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ title: notifTitle, message: notifMessage })
      })
      if (res.ok) {
        toast.success('Update broadcasted to all users!')
        setNotifTitle('')
        setNotifMessage('')
      }
    } catch (e) { toast.error('Error broadcasting notification') } finally { setBroadcasting(false) }
  }

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0])
      if (!title) setTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''))
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) { setFile(f); if (!title) setTitle(f.name.replace(/\.[^/.]+$/, '')) }
  }

  const handleUpload = async () => {
    if (!file) return toast.error('Please select a file')
    if (!title.trim()) return toast.error('Please enter a document title')
    setUploading(true)
    setUploadResult(null)
    const fd = new FormData()
    fd.append('document', file)
    fd.append('title', title)
    fd.append('isPremium', isPremium)
    try {
      const res = await fetch(`${API}/api/knowledge/ingest`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token()}` },
        body: fd
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Document ingested!')
        setUploadResult(data)
        setFile(null)
        setTitle('')
        setIsPremium(false)
        fetchStats()
        fetchDocuments()
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch (e) {
      toast.error('Network error. Is the server running?')
    } finally { setUploading(false) }
  }

  const handleDeleteDoc = async (docTitle) => {
    if (!window.confirm(`Delete all chunks for "${docTitle}"?`)) return
    try {
      const res = await fetch(`${API}/api/knowledge/documents/${encodeURIComponent(docTitle)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message)
        fetchDocuments()
        fetchStats()
      } else {
        toast.error(data.error)
      }
    } catch (e) { toast.error('Failed to delete') }
  }

  const handleClearCache = async () => {
    if (!window.confirm('Clear ALL semantic cache entries? This cannot be undone.')) return
    try {
      const res = await fetch(`${API}/api/knowledge/cache`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      const data = await res.json()
      if (res.ok) { toast.success(data.message); fetchStats() }
      else toast.error(data.error)
    } catch (e) { toast.error('Failed to clear cache') }
  }

  const handleUploadMarket = async () => {
    if (!marketFile) return toast.error('Please select a file')
    if (!marketTitle.trim()) return toast.error('Please enter a title')
    setUploading(true)
    const fd = new FormData()
    fd.append('document', marketFile)
    fd.append('title', marketTitle)
    fd.append('isFree', marketIsFree)
    fd.append('price', marketPrice)
    fd.append('isDownloadable', marketIsDownloadable)
    try {
      const res = await fetch(`${API}/api/marketplace/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token()}` },
        body: fd
      })
      if (res.ok) {
        toast.success('Resource uploaded!')
        setMarketFile(null)
        setMarketTitle('')
        setMarketPrice(0)
        fetchMarketResources()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Upload failed')
      }
    } catch (e) {
      toast.error('Network error')
    } finally { setUploading(false) }
  }

  const handleDeleteMarket = async (id) => {
    if (!window.confirm('Delete this resource?')) return
    try {
      const res = await fetch(`${API}/api/marketplace/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (res.ok) {
        toast.success('Deleted')
        fetchMarketResources()
      } else {
        toast.error('Failed to delete')
      }
    } catch (e) { toast.error('Network error') }
  }

  const handleToggleMarketStatus = async (resObj) => {
    try {
      const res = await fetch(`${API}/api/marketplace/${resObj.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFree: !resObj.isFree, price: resObj.price, isDownloadable: resObj.isDownloadable })
      })
      if (res.ok) {
        toast.success('Status updated')
        fetchMarketResources()
      }
    } catch (e) { toast.error('Network error') }
  }

  return (
    <div className="page-body" style={{ maxWidth: 1100 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #0d9488, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={18} color="#fff" />
            </div>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.7rem', fontWeight: 800 }}>
              Admin <span className="gradient-text">Control Panel</span>
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Upload NCERT content, monitor app performance & manage the AI knowledge base
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => { fetchStats(); fetchDocuments() }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <StatCard icon={Users} label="Total Students" value={stats.totalUsers} color="#0d9488" sub="Registered accounts" />
        <StatCard icon={TrendingUp} label="AI Queries Served" value={stats.totalQueries} color="#10b981" sub="Across all users" />
        <StatCard icon={Zap} label="Semantic Cache Hits" value={stats.cacheHits} color="#f59e0b" sub="0 API cost queries" />
        <StatCard icon={Database} label="Knowledge Chunks" value={stats.documentChunks} color="#06b6d4" sub="In RAG vector DB" />
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '1.5rem' }}>
        {[
          { id: 'upload', label: 'Upload Content', icon: Upload },
          { id: 'marketplace', label: 'Marketplace', icon: FileText },
          { id: 'documents', label: `Knowledge Base (${documents.length})`, icon: BookOpen },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'feedback', label: 'Feedback & Updates', icon: MessageSquare },
          { id: 'system', label: 'System', icon: Server },
        ].map(t => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Icon size={14} /> {t.label}
            </button>
          )
        })}
      </div>

      {/* ── TAB: Upload ───────────────────────────────────────── */}
      {tab === 'upload' && (
        <div className="card" style={{ padding: '2rem' }}>
          <h3 style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '1.1rem' }}>Ingest Document into RAG Pipeline</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.75rem', lineHeight: 1.6 }}>
            Upload your NCERT PDFs here. The system will extract text, split it into chunks, convert each chunk
            into a vector embedding, and store it in the high-performance vector knowledge base — making it available to the AI Tutor instantly.
          </p>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              Document Title *
            </label>
            <input
              className="input"
              type="text"
              placeholder="e.g. NCERT Physics Class 12 — Chapter 1 Electric Charges"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          {/* Drag & Drop Zone */}
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? 'var(--accent)' : file ? 'var(--success)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              padding: '3rem 2rem',
              textAlign: 'center',
              marginBottom: '1.5rem',
              background: dragOver ? 'rgba(13,148,136,0.05)' : file ? 'rgba(16,185,129,0.04)' : 'rgba(255,255,255,0.01)',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <input ref={fileRef} type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={handleFileChange} />
            {file ? (
              <>
                <CheckCircle size={36} style={{ color: 'var(--success)', marginBottom: '0.75rem' }} />
                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>{file.name}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{(file.size / 1024 / 1024).toFixed(2)} MB — Click to change</p>
              </>
            ) : (
              <>
                <Upload size={36} style={{ color: 'var(--accent)', marginBottom: '0.75rem' }} />
                <h4 style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>Drag & drop your file here</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>or click to browse — Supports .PDF and .TXT, up to 50 MB</p>
              </>
            )}
          </div>

          <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius)' }}>
            <input 
              type="checkbox" 
              id="isPremium" 
              checked={isPremium} 
              onChange={e => setIsPremium(e.target.checked)} 
              style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
            <div>
              <label htmlFor="isPremium" style={{ fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer', display: 'block', marginBottom: '0.2rem' }}>
                Premium Content Only 🔒
              </label>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                If checked, free users will not be able to read this PDF or query it via the AI Tutor.
              </p>
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleUpload}
            disabled={!file || uploading || !title.trim()}
          >
            {uploading
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Extracting & Embedding Chunks...</>
              : <><Upload size={16} /> Ingest into Knowledge Base</>}
          </button>

          {uploadResult && (
            <div className="fade-in" style={{ marginTop: '1.5rem', padding: '1rem 1.25rem', background: 'rgba(16,185,129,0.1)', border: '1px solid var(--success)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <CheckCircle style={{ color: 'var(--success)', flexShrink: 0 }} />
              <div>
                <p style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.9rem' }}>{uploadResult.message}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                  Each chunk is now searchable by the AI Tutor for all students.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Marketplace ───────────────────────────────────── */}
      {tab === 'marketplace' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '2rem' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '1.1rem' }}>Upload New Resource</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Upload PDFs directly for students. They will appear in the "Other PDFs" section in the Library. Free users will get a 2-page preview for paid content.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Document Title *</label>
                <input className="input" type="text" value={marketTitle} onChange={e => setMarketTitle(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>PDF File *</label>
                <input className="input" type="file" accept=".pdf" onChange={e => {
                  if (e.target.files?.[0]) {
                    setMarketFile(e.target.files[0])
                    if (!marketTitle) setMarketTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''))
                  }
                }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={marketIsFree} onChange={e => setMarketIsFree(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
                <span style={{ fontSize: '0.9rem' }}>Is Free?</span>
              </label>
              
              {!marketIsFree && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.9rem' }}>Price (₹):</span>
                  <input type="number" className="input" style={{ width: 100, padding: '0.2rem 0.5rem' }} value={marketPrice} onChange={e => setMarketPrice(e.target.value)} />
                </label>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={marketIsDownloadable} onChange={e => setMarketIsDownloadable(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
                <span style={{ fontSize: '0.9rem' }}>Allow Download</span>
              </label>
            </div>

            <button className="btn btn-primary" onClick={handleUploadMarket} disabled={uploading || !marketFile || !marketTitle}>
              {uploading ? 'Uploading...' : 'Upload Resource'}
            </button>
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Uploaded Resources</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {marketResources.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No resources uploaded yet.</p> : null}
              {marketResources.map(r => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{r.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {r.isFree ? <span style={{ color: 'var(--success)' }}>Free</span> : <span style={{ color: 'var(--warning)' }}>Paid (₹{r.price})</span>} • 
                      {r.isDownloadable ? ' Downloadable' : ' View Only'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleToggleMarketStatus(r)}>
                      {r.isFree ? 'Make Paid' : 'Make Free'}
                    </button>
                    <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }} onClick={() => handleDeleteMarket(r.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: Knowledge Base ───────────────────────────────── */}
      {tab === 'documents' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontWeight: 700, fontSize: '1.05rem' }}>Uploaded Documents</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '0.2rem' }}>
                {documents.length} document(s) in the vector store
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={fetchDocuments}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {loadingDocs ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <span className="spinner" style={{ width: 24, height: 24, borderWidth: 2, margin: '0 auto 1rem', display: 'block' }} />
              Loading documents…
            </div>
          ) : documents.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Database size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p style={{ fontSize: '0.95rem' }}>No documents uploaded yet.</p>
              <p style={{ fontSize: '0.82rem', marginTop: '0.4rem' }}>Go to the <strong style={{ color: 'var(--accent)' }}>Upload Content</strong> tab to add your first NCERT PDF.</p>
            </div>
          ) : (
            <div>
              {/* Table Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 180px 60px', gap: '1rem', padding: '0.75rem 1.5rem', background: 'var(--bg-secondary)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <div>Document</div>
                <div>Chunks</div>
                <div>Uploaded</div>
                <div></div>
              </div>
              {documents.map((doc, i) => (
                <div
                  key={i}
                  style={{ display: 'grid', gridTemplateColumns: '1fr 120px 180px 60px', gap: '1rem', padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', alignItems: 'center', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(13,148,136,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileText size={16} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{doc.title}</div>
                    </div>
                  </div>
                  <div>
                    <span style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-3)', padding: '0.25rem 0.6rem', borderRadius: 999, fontSize: '0.8rem', fontWeight: 700 }}>
                      {doc.chunks} chunks
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {new Date(doc.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div>
                    <button
                      onClick={() => handleDeleteDoc(doc.title)}
                      title="Delete document"
                      style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; e.currentTarget.style.borderColor = 'var(--danger)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)' }}
                    >
                      <Trash2 size={15} style={{ color: 'var(--danger)' }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Users ───────────────────────────────────────── */}
      {tab === 'users' && (
        <div className="card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={18} style={{ color: 'var(--accent)' }} /> Registered Users
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={fetchUsers}>
              <RefreshCw size={14} className={loadingUsers ? 'spin' : ''} /> Refresh List
            </button>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 600 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Name</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Email</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Plan</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Joined</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {!Array.isArray(users) || users.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      {loadingUsers ? 'Loading registered users...' : 'No registered users found.'}
                    </td>
                  </tr>
                ) : (
                  users.map(u => {
                    const initial = (u.name || u.email || 'U').charAt(0).toUpperCase()
                    const dateFormatted = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'
                    return (
                      <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '1rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700 }}>
                            {initial}
                          </div>
                          <div>
                            <div>{u.name || 'Student'}</div>
                            {u.isAdmin && <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 700 }}>Admin</span>}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{u.email}</td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                            <span style={{ 
                              background: u.plan === 'annual' ? 'rgba(245,158,11,0.15)' : u.plan === 'pro' ? 'rgba(13,148,136,0.15)' : 'var(--bg-secondary)', 
                              color: u.plan === 'annual' ? '#f59e0b' : u.plan === 'pro' ? 'var(--accent)' : 'var(--text-muted)', 
                              border: `1px solid ${u.plan === 'annual' ? 'rgba(245,158,11,0.3)' : u.plan === 'pro' ? 'rgba(13,148,136,0.3)' : 'var(--border)'}`,
                              padding: '0.25rem 0.6rem', 
                              borderRadius: 999, 
                              fontSize: '0.72rem', 
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem'
                            }}>
                              {u.plan === 'annual' ? '👑 Premium 1Yr' : u.plan === 'pro' ? '⚡ Pro Paid' : 'Free'}
                            </span>
                            <select
                              value={u.plan || 'free'}
                              onChange={(e) => handleOpenPlanModal(u, e.target.value)}
                              title="Change Plan Access"
                              style={{
                                padding: '0.25rem 0.5rem',
                                borderRadius: 6,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                            >
                              <option value="free">Free Tier</option>
                              <option value="pro">Pro (Monthly)</option>
                              <option value="annual">Premium 1 Year</option>
                            </select>
                          </div>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {dateFormatted}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                            <button
                              onClick={() => handleOpenPlanModal(u, u.plan === 'annual' ? 'free' : 'annual')}
                              title={u.plan === 'annual' ? "Downgrade to Free" : "Grant 1 Year Premium"}
                              style={{ 
                                height: 30, 
                                padding: '0 0.6rem', 
                                borderRadius: 8, 
                                background: u.plan === 'annual' ? 'rgba(245,158,11,0.1)' : 'rgba(13,148,136,0.1)', 
                                border: `1px solid ${u.plan === 'annual' ? 'rgba(245,158,11,0.3)' : 'rgba(13,148,136,0.3)'}`, 
                                color: u.plan === 'annual' ? '#f59e0b' : 'var(--accent)',
                                cursor: 'pointer', 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '0.35rem', 
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                transition: 'all 0.2s' 
                              }}
                            >
                              <Crown size={13} /> {u.plan === 'annual' ? 'Set Free' : 'Give 1Yr'}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id, u.name || u.email)}
                              title="Remove user"
                              style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; e.currentTarget.style.borderColor = 'var(--danger)' }}
                              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)' }}
                            >
                              <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB: Feedback & Updates ───────────────────────────────────────── */}
      {tab === 'feedback' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ padding: '2rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Send size={18} style={{ color: 'var(--accent)' }} /> Broadcast Update
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Send a notification to all users. It will appear in their Bell icon menu.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Notification Title (e.g., Feature Update: Analytics)"
                value={notifTitle}
                onChange={e => setNotifTitle(e.target.value)}
              />
              <textarea 
                className="input-field" 
                rows="3" 
                placeholder="Notification Message..."
                value={notifMessage}
                onChange={e => setNotifMessage(e.target.value)}
              />
              <button 
                className="btn btn-primary" 
                style={{ alignSelf: 'flex-start' }}
                onClick={handleBroadcast}
                disabled={broadcasting}
              >
                {broadcasting ? 'Broadcasting...' : 'Broadcast Notification'}
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontWeight: 700, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={18} style={{ color: 'var(--accent)' }} /> User Feedback
              </h3>
              <button className="btn btn-secondary btn-sm" onClick={fetchFeedback}>
                <RefreshCw size={14} className={loadingFeedback ? 'spin' : ''} /> Refresh
              </button>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 600 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>User</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Type</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Message</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Date</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {feedback.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        No feedback found.
                      </td>
                    </tr>
                  ) : (
                    feedback.map(f => (
                      <tr key={f.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '1rem', fontWeight: 500 }}>
                          <div>{f.user?.name || 'Unknown'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>{f.user?.email}</div>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            background: f.type === 'problem' ? 'rgba(239,68,68,0.1)' : f.type === 'compliment' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', 
                            color: f.type === 'problem' ? 'var(--danger)' : f.type === 'compliment' ? 'var(--success)' : 'var(--warning)', 
                            padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase'
                          }}>
                            {f.type}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: 300, wordWrap: 'break-word' }}>
                          {f.message}
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {new Date(f.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                          <button
                            onClick={() => handleResolveFeedback(f.id)}
                            title="Resolve / Delete"
                            style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                          >
                            <CheckCircle size={14} style={{ color: 'var(--success)' }} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: System ──────────────────────────────────────── */}
      {tab === 'system' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Semantic Cache */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Zap size={18} style={{ color: 'var(--warning)' }} /> Semantic AI Cache
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.6 }}>
                  When a student asks a question that is <strong style={{ color: 'var(--text-primary)' }}>95%+ similar</strong> to a previously answered question,
                  the cached response is returned instantly — saving API costs and reducing latency.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ padding: '1rem 1.5rem', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 'var(--radius)', flex: 1, minWidth: 160 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Cached Answers</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--warning)' }}>{stats.cacheHits}</div>
              </div>
              <div style={{ padding: '1rem 1.5rem', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius)', flex: 1, minWidth: 160 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Estimated Savings</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--success)' }}>₹{(stats.cacheHits * 3).toFixed(0)}</div>
              </div>
            </div>
            <button
              className="btn btn-sm"
              onClick={handleClearCache}
              style={{ marginTop: '1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}
            >
              <Trash2 size={14} /> Clear Semantic Cache
            </button>
          </div>

          {/* RAG Pipeline Info */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Server size={18} style={{ color: 'var(--accent-3)' }} /> RAG Pipeline Status
            </h3>
            {[
              { step: '1. Student asks a question', status: 'active', detail: 'Question is received by the secure API gateway' },
              { step: '2. Knowledge vault check', status: 'active', detail: `Checks ${stats.cacheHits} verified embeddings for instant match` },
              { step: '3. Vector knowledge search', status: 'active', detail: `Searches ${stats.documentChunks} verified NCERT chunks via vector index` },
              { step: '4. Context-augmented AI call', status: 'active', detail: 'Relevant syllabus chunks are calibrated into the JEE Genius AI prompt' },
              { step: '5. Knowledge acceleration', status: 'active', detail: 'Answer is verified and stored in the Accelerated Knowledge Vault for instant future retrieval' },
            ].map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '0.75rem 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', marginTop: 6, flexShrink: 0, boxShadow: '0 0 8px var(--success)' }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{step.step}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{step.detail}</div>
                </div>
                <div style={{ marginLeft: 'auto', flexShrink: 0 }}>
                  <span style={{ background: 'rgba(16,185,129,0.12)', color: 'var(--success)', padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700 }}>ACTIVE</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODAL: Plan Change Confirmation ───────────────────────────── */}
      {planModal.isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="card" style={{
            maxWidth: 480,
            width: '100%',
            padding: '2rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            border: '1px solid rgba(13,148,136,0.3)',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: planModal.targetPlan === 'annual' ? 'rgba(245,158,11,0.15)' : 'rgba(13,148,136,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: planModal.targetPlan === 'annual' ? '#f59e0b' : 'var(--accent)'
              }}>
                {planModal.targetPlan === 'annual' ? <Crown size={24} /> : <ShieldCheck size={24} />}
              </div>
              <div>
                <h3 style={{ fontWeight: 800, fontSize: '1.2rem', margin: 0 }}>Confirm Plan Change</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>Administrator Access Control</p>
              </div>
            </div>

            <div style={{
              background: 'var(--bg-secondary)',
              borderRadius: 12,
              padding: '1rem',
              marginBottom: '1.5rem',
              border: '1px solid var(--border)'
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem', fontWeight: 600 }}>STUDENT ACCOUNT</div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>{planModal.user?.name || 'Student'}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>{planModal.user?.email}</div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: 'var(--bg-card)', borderRadius: 8 }}>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>CURRENT PLAN</div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                    {planModal.user?.plan || 'FREE'}
                  </span>
                </div>
                <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>NEW PLAN</div>
                  <span style={{
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: planModal.targetPlan === 'annual' ? '#f59e0b' : planModal.targetPlan === 'pro' ? 'var(--accent)' : 'var(--text-primary)'
                  }}>
                    {planModal.targetPlan === 'annual' ? '👑 PREMIUM 1 YR' : planModal.targetPlan === 'pro' ? '⚡ PRO (PAID)' : 'FREE TIER'}
                  </span>
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              Are you sure you want to update this user's subscription access? The student will immediately receive all benefits, quotas, and limits of the <strong>{planModal.targetPlan === 'annual' ? 'Premium 1 Year' : planModal.targetPlan === 'pro' ? 'Pro Monthly' : 'Free Tier'}</strong> plan.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPlanModal({ isOpen: false, user: null, targetPlan: 'free', loading: false })}
                disabled={planModal.loading}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleConfirmPlanChange}
                disabled={planModal.loading}
                style={{
                  background: planModal.targetPlan === 'annual' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : undefined,
                  border: 'none',
                  color: '#fff'
                }}
              >
                {planModal.loading ? 'Updating Plan...' : 'Yes, Confirm & Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
