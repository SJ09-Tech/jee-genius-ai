import { useState, useEffect } from 'react'
import { Book, Download, Loader2, X, Lock, ExternalLink, Sparkles, ShieldCheck, FileText, ChevronRight } from 'lucide-react'
import { useApp } from '../App'
import toast from 'react-hot-toast'

import { API_BASE_URL as API, getAuthToken as token } from '../utils/apiConfig'

export default function Library() {
  const { navigate } = useApp()
  const [ncertBooks, setNcertBooks] = useState({})
  const [otherPdfs, setOtherPdfs] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeItem, setActiveItem] = useState(null) // Active item being viewed
  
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

  const handleOpenChapter = (doc) => {
    setActiveItem(doc)
  }

  const closeViewer = () => setActiveItem(null)

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Loader2 className="animate-spin" size={32} style={{ color: 'var(--accent)' }} />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', animation: 'fade-in 0.4s ease-out' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, fontFamily: 'Space Grotesk', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
              📚 High-Yield Library &amp; Official Portals
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: 650 }}>
              Original chapter concept handbooks, speed shortcuts &amp; direct links to official government NCERT repositories.
            </p>
          </div>
          <a
            href="https://ncert.nic.in/textbook.php"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            NCERT Official Portal <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Compliance & Original Content Guarantee Banner */}
      <div style={{
        padding: '1rem 1.25rem',
        borderRadius: 10,
        background: 'rgba(13,148,136,0.08)',
        border: '1px solid rgba(13,148,136,0.25)',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        fontSize: '0.85rem',
        lineHeight: 1.6
      }}>
        <ShieldCheck size={24} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <div>
          <strong style={{ color: '#fff' }}>100% Original Content Guarantee:</strong> All revision handbooks and concept digests provided in this app are original educational assets created by JEE Genius AI. For full, unedited official NCERT textbooks, students may access the free Government portal at <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-3)', textDecoration: 'underline' }}>ncert.nic.in</a>.
        </div>
      </div>

      {/* Other PDFs / Curated Original Handbooks */}
      {otherPdfs.length > 0 && (
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--accent-2)' }}>
            Original High-Yield Handbooks
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {otherPdfs.map(doc => (
              <div 
                key={doc.id} 
                className="card hover-glow" 
                style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.8rem', cursor: 'pointer', position: 'relative', overflow: 'hidden' }} 
                onClick={() => handleOpenChapter({
                  title: doc.title,
                  isMarketplace: true,
                  fileUrl: doc.fileUrl,
                  isLocked: doc.isLocked || false,
                  isDownloadable: doc.isDownloadable
                })}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ background: doc.isFree ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', padding: '0.8rem', borderRadius: '0.5rem' }}>
                    <Book size={24} style={{ color: doc.isFree ? 'var(--success)' : 'var(--warning)' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      {doc.title}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Original Concept Guide
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--success)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>
                    {doc.isFree ? 'Free' : `₹${doc.price}`}
                  </span>
                  <button className="btn btn-secondary btn-sm" style={{ padding: '0.35rem 0.75rem' }}>
                    Read Guide
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NCERT Syllabus Structure & Original Guides */}
      <div style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--accent)' }}>
          JEE Syllabus Concept Handbooks (Class 11 &amp; 12)
        </h2>

        {/* Level 1: Classes */}
        {!activeClassFolder && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            {Object.keys(ncertBooks).map(className => (
              <div 
                key={className} 
                className="card hover-glow" 
                style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} 
                onClick={() => setActiveClassFolder(className)}
              >
                <div style={{ background: 'rgba(13, 148, 136, 0.15)', padding: '1rem', borderRadius: '0.75rem' }}>
                  <Book size={28} style={{ color: 'var(--accent)' }} />
                </div>
                <div>
                  <h4 style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{className}</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {Object.keys(ncertBooks[className] || {}).length} Subjects · Complete Syllabus
                  </span>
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
            <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
              {activeClassFolder} Subjects
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
              {Object.keys(ncertBooks[activeClassFolder] || {}).map(subject => (
                <div 
                  key={subject} 
                  className="card hover-glow" 
                  style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} 
                  onClick={() => setActiveSubjectFolder(subject)}
                >
                  <div style={{ background: 'rgba(6, 182, 212, 0.15)', padding: '1rem', borderRadius: '0.75rem' }}>
                    <Sparkles size={26} style={{ color: 'var(--accent-3)' }} />
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{subject}</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {ncertBooks[activeClassFolder][subject]?.length || 0} Chapter Digests
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Level 3: Chapters */}
        {activeClassFolder && activeSubjectFolder && (
          <div>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }} onClick={() => setActiveSubjectFolder(null)}>
              ← Back to {activeClassFolder} Subjects
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {activeClassFolder} — {activeSubjectFolder}
              </h3>
              <a 
                href="https://ncert.nic.in/textbook.php" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}
              >
                Official NCERT Textbooks <ExternalLink size={12} />
              </a>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {(ncertBooks[activeClassFolder][activeSubjectFolder] || []).map((doc, idx) => (
                <div 
                  key={idx} 
                  className="card hover-glow" 
                  style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.8rem', cursor: 'pointer' }} 
                  onClick={() => handleOpenChapter(doc)}
                >
                  <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'rgba(13, 148, 136, 0.12)', padding: '0.75rem', borderRadius: '0.5rem', flexShrink: 0 }}>
                      <FileText size={22} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.4, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                        {doc.title}
                      </h4>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Original AI Concept Guide
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-3)', background: 'rgba(6,182,212,0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>
                      High-Yield
                    </span>
                    <button className="btn btn-secondary btn-sm" style={{ padding: '0.35rem 0.75rem' }}>
                      Study Guide <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chapter Reader / Details Modal */}
      {activeItem && (
        <div 
          onClick={closeViewer}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 10000, padding: '1rem',
            animation: 'fade-in 0.2s ease-out'
          }}
        >
          <div 
            className="card" 
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 640, width: '100%', padding: '2rem', maxHeight: '85vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Original Study Digest
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0.25rem 0 0', color: 'var(--text-primary)' }}>
                  {activeItem.title}
                </h3>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={closeViewer} style={{ padding: '0.4rem' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: 10, border: '1px solid var(--border)', marginBottom: '1.5rem', fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              <p style={{ margin: '0 0 1rem' }}>
                📖 <strong>Chapter Highlights &amp; High-Yield Focus:</strong><br />
                Master core formulas, typical IIT-JEE trick questions, and key derivation steps for this chapter with AI-guided assistance.
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                  <Sparkles size={16} style={{ color: 'var(--accent-3)' }} />
                  <span>Interactive Formula Sheet &amp; Derivations available</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                  <Book size={16} style={{ color: 'var(--accent)' }} />
                  <span>Chapter-wise PYQ practice sets with detailed solutions</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  closeViewer()
                  navigate('formulas')
                }}
              >
                <Sparkles size={16} /> Open Formula Digest
              </button>
              <a 
                href={activeItem.officialPortalUrl || "https://ncert.nic.in/textbook.php"}
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-secondary" 
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center' }}
              >
                Official NCERT Portal <ExternalLink size={14} />
              </a>
            </div>

            <div style={{ marginTop: '1.25rem', fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              ⚠️ Disclaimer: Content developed independently by JEE Genius AI for guidance. Not affiliated with NCERT or NTA.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
