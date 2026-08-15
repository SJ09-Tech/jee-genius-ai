import { useState, useEffect } from 'react'
import { Book, Download, Loader2 } from 'lucide-react'
import { useApp } from '../App'
import toast from 'react-hot-toast'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const token = () => localStorage.getItem('sjtech_token') || ''

export default function NCERTLibrary() {
  const { user } = useApp()
  const [books, setBooks] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBooks()
  }, [])

  const fetchBooks = async () => {
    try {
      const res = await fetch(`${API}/api/ncert/books`, {
        headers: { Authorization: `Bearer ${token()}` }
      })
      if (!res.ok) throw new Error('Failed to fetch books')
      const data = await res.json()
      setBooks(data)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = (bookTitle, isPremium) => {
    if (isPremium && user?.plan === 'free' && user?.email !== 'admin@sjtech.com') {
      toast.error('This book is Premium only. Please upgrade to Pro.')
      return
    }
    toast.success(`Downloading ${bookTitle}...`)
    // In a real app, this would trigger a presigned URL download from S3/Supabase.
    // For now, we simulate a download starting.
    setTimeout(() => {
      toast.success(`${bookTitle} downloaded!`)
    }, 2000)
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
          NCERT Library
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
          Access all official NCERT textbooks, digitized for JEE preparation.
        </p>
      </div>

      {Object.entries(books).map(([className, subjects]) => (
        <div key={className} style={{ marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--accent)' }}>
            {className}
          </h2>

          {Object.entries(subjects).map(([subject, docs]) => {
            if (!docs || docs.length === 0) return null
            return (
              <div key={subject} style={{ marginBottom: '2rem', paddingLeft: '1rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-primary)' }}>
                  {subject}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                  {docs.map(doc => (
                    <div key={doc.title} className="card hover-glow" style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem', cursor: 'pointer' }} onClick={() => handleDownload(doc.title, doc.isPremium)}>
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                        <div style={{ background: 'rgba(13, 148, 136, 0.1)', padding: '0.8rem', borderRadius: '0.5rem' }}>
                          <Book size={24} style={{ color: 'var(--accent)' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                            {doc.title}
                          </h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {doc.chunks} Pages
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        {doc.isPremium ? (
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>
                            Premium
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--success)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '1rem' }}>
                            Free
                          </span>
                        )}
                        <button className="btn btn-secondary btn-sm" style={{ padding: '0.4rem' }}>
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ))}

      {Object.keys(books).length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
          <Book size={48} style={{ opacity: 0.2, margin: '0 auto 1rem auto' }} />
          <p>No books available yet. Admins can upload them from the dashboard.</p>
        </div>
      )}
    </div>
  )
}
