import { useState, useEffect } from 'react'
import { Book, Download, Loader2, X, Lock } from 'lucide-react'
import { useApp } from '../App'
import toast from 'react-hot-toast'

import { API_BASE_URL as API, getAuthToken as token } from '../utils/apiConfig'

export default function Library() {
  const { navigate } = useApp()
  const [ncertBooks, setNcertBooks] = useState({})
  const [otherPdfs, setOtherPdfs] = useState([])
  const [loading, setLoading] = useState(true)
  const [activePdf, setActivePdf] = useState(null) // { title, url, isLocked, isDownloadable }
  
  // Folder navigation state
  const [activeClassFolder, setActiveClassFolder] = useState(null)
  const [activeSubjectFolder, setActiveSubjectFolder] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [ncertRes, otherRes] = await Promise.all([
        fetch(`${API}/api/ncert/books`, { headers: { Authorization: `Bearer ${token()}` } }),
        fetch(`${API}/api/marketplace`, { headers: { Authorization: `Bearer ${token()}` } })
      ])
      
      if (ncertRes.ok) setNcertBooks(await ncertRes.json())
      if (otherRes.ok) setOtherPdfs(await otherRes.json())
    } catch (e) {
      toast.error('Failed to load library')
    } finally {
      setLoading(false)
    }
  }

  const handleViewBook = (doc, isMarketplace = false) => {
    setActivePdf({ 
      title: doc.title, 
      url: isMarketplace ? `${API}${doc.fileUrl}` : doc.pdfUrl,
      isLocked: doc.isLocked || false,
      isDownloadable: isMarketplace ? doc.isDownloadable : true
    })
  }

  const closeViewer = () => setActivePdf(null)

  const downloadDirect = () => {
    if (!activePdf?.url || !activePdf?.isDownloadable) return;
    toast.success(`Downloading ${activePdf.title}...`)
    window.open(activePdf.url, '_blank')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Loader2 className="animate-spin" size={32} style={{ color: 'var(--accent)' }} />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', animation: 'fade-in 0.4s ease-out' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'Space Grotesk', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
          Library
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
          Access official NCERT textbooks and premium study materials for JEE preparation.
        </p>
      </div>

      {/* Other PDFs / Marketplace */}
      {otherPdfs.length > 0 && (
        <div style={{ marginBottom: '4rem' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--accent-2)' }}>
            Study Materials
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {otherPdfs.map(doc => (
              <div key={doc.id} className="card hover-glow" style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem', cursor: 'pointer', position: 'relative', overflow: 'hidden' }} onClick={() => handleViewBook(doc, true)}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ background: doc.isFree ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', padding: '0.8rem', borderRadius: '0.5rem' }}>
                    <Book size={24} style={{ color: doc.isFree ? 'var(--success)' : 'var(--warning)' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      {doc.title}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {doc.isDownloadable ? 'Downloadable PDF' : 'View Only PDF'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  {doc.isFree ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--success)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>Free</span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>Paid (₹{doc.price})</span>
                  )}
                  <button className="btn btn-secondary btn-sm" style={{ padding: '0.4rem' }}>
                    {doc.isLocked ? 'Preview' : 'Read'}
                  </button>
                </div>
                {doc.isLocked && (
                  <div style={{ position: 'absolute', top: 10, right: -25, background: 'var(--danger)', color: '#fff', fontSize: '0.65rem', fontWeight: 800, padding: '0.2rem 2rem', transform: 'rotate(45deg)', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                    LOCKED
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NCERT Folders */}
      <div style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--accent)' }}>
          NCERT Books
        </h2>

        {/* Level 1: Classes */}
        {!activeClassFolder && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {Object.keys(ncertBooks).map(className => (
              <div key={className} className="card hover-glow" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={() => setActiveClassFolder(className)}>
                <div style={{ background: 'rgba(13, 148, 136, 0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                </div>
                <div>
                  <h4 style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{className}</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{Object.keys(ncertBooks[className] || {}).length} Subjects</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Level 2: Subjects */}
        {activeClassFolder && !activeSubjectFolder && (
          <div>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }} onClick={() => setActiveClassFolder(null)}>
              ← Back to Classes
            </button>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 600, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
              {activeClassFolder} Subjects
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
              {Object.keys(ncertBooks[activeClassFolder] || {}).map(subject => (
                <div key={subject} className="card hover-glow" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={() => setActiveSubjectFolder(subject)}>
                  <div style={{ background: 'rgba(6, 182, 212, 0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{subject}</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{ncertBooks[activeClassFolder][subject]?.length || 0} PDFs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Level 3: PDFs */}
        {activeClassFolder && activeSubjectFolder && (
          <div>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }} onClick={() => setActiveSubjectFolder(null)}>
              ← Back to Subjects
            </button>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 600, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
              {activeClassFolder} — {activeSubjectFolder}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {(ncertBooks[activeClassFolder][activeSubjectFolder] || []).map(doc => (
                <div key={doc.title} className="card hover-glow" style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem', cursor: 'pointer' }} onClick={() => handleViewBook(doc, false)}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'rgba(13, 148, 136, 0.1)', padding: '0.8rem', borderRadius: '0.5rem' }}>
                      <Book size={24} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                        {doc.title}
                      </h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {doc.chunks || 'PDF'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--success)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>
                      Free
                    </span>
                    <button className="btn btn-secondary btn-sm" style={{ padding: '0.4rem' }}>
                      Read
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {Object.keys(ncertBooks).length === 0 && otherPdfs.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
          <Book size={48} style={{ opacity: 0.2, margin: '0 auto 1rem auto' }} />
          <p>No books available yet. Admins can upload them from the dashboard.</p>
        </div>
      )}

      {/* PDF Viewer Modal */}
      {activePdf && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
          display: 'flex', flexDirection: 'column', zIndex: 1000,
          animation: 'fade-in 0.2s ease-out'
        }}>
          {/* Modal Header */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.75rem 1rem', background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border)', gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden', minWidth: 0 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activePdf.title}</h3>
              {activePdf.isLocked && (
                <span style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                  <Lock size={11} /> PREVIEW
                </span>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0 }}>
              {activePdf.isDownloadable && !activePdf.isLocked && (
                <button className="btn btn-primary btn-sm" onClick={downloadDirect} style={{ padding: '0.4rem 0.75rem' }}>
                  <Download size={15} /> <span className="topbar-hide-mobile">Download</span>
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={closeViewer} style={{ padding: '0.4rem' }} aria-label="Close viewer">
                <X size={20} />
              </button>
            </div>
          </div>
          
          {/* Preview Warning Banner */}
          {activePdf.isLocked && (
            <div style={{ background: 'var(--warning)', color: '#000', padding: '0.75rem', textAlign: 'center', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
              <span>You are viewing a 2-page preview. Unlock the full document by upgrading your plan!</span>
              <button className="btn btn-sm" style={{ background: '#000', color: 'var(--warning)', border: 'none' }} onClick={() => navigate('settings')}>
                Upgrade Now
              </button>
            </div>
          )}

          {/* PDF Iframe */}
          <div style={{ flex: 1, background: '#e5e5e5' }}>
            <iframe
              src={activePdf.url}
              title={activePdf.title}
              width="100%"
              height="100%"
              style={{ border: 'none' }}
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  )
}
