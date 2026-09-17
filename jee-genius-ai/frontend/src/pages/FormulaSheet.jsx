import { useState, useEffect } from 'react'
import PremiumGate from '../components/PremiumGate'
import { useApp } from '../App'
import { generateFormulaSheet, canQuery } from '../utils/aiCore'
import { downloadTextAsPDF } from '../utils/pdfExport'
import QueryLimitBanner from '../components/QueryLimitBanner'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { Download, Zap, Lock } from 'lucide-react'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'

const COLORS = {
  Physics: '#3b82f6',
  Chemistry: '#10b981',
  Mathematics: '#f59e0b',
  Biology: '#10b981',
  'General Ability (GAT)': '#f59e0b'
}

export default function FormulaSheet() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  
  const subjectsList = getSubjectsForExam(selectedExam)
  const [subject, setSubject] = useState(subjectsList[0] || 'Physics')
  const [chapter, setChapter] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  // Reset selected subject when switching exams
  useEffect(() => {
    const newSubs = getSubjectsForExam(selectedExam)
    setSubject(newSubs[0] || 'Physics')
    setChapter('')
    setContent('')
  }, [selectedExam])

  const chaptersList = getChaptersForSubject(selectedExam, subject)

  // Load cached formula sheet when changing chapter or exam
  useEffect(() => {
    if (!chapter) {
      setContent('')
      return
    }
    const cacheKey = `jg_formula_${selectedExam}_${subject}_${chapter}`
    const cached = localStorage.getItem(cacheKey)
    if (cached && !cached.includes('GEMINI_API_KEY') && !cached.includes('Topic: You are JEE Genius AI')) {
      setContent(cached)
    } else {
      localStorage.removeItem(cacheKey)
      setContent('')
    }
  }, [selectedExam, subject, chapter])

  const generate = async () => {
    if (!chapter) { toast.error('Select a chapter first'); return }
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro.'); navigate('settings'); return }
    setLoading(true); setContent('')
    try {
      const result = await generateFormulaSheet(subject, chapter, selectedExam)
      setContent(result)
      localStorage.setItem(`jg_formula_${selectedExam}_${subject}_${chapter}`, result)
      toast.success('Formula sheet generated!')
    } catch (e) {
      toast.error(e.message === 'OWNER_KEY_MISSING' ? 'AI is being set up, check back soon.' : e.message)
    } finally { setLoading(false) }
  }

  const download = () => {
    if (!content) { toast.error('Generate a formula sheet first'); return }
    if (plan === 'free') { toast.error('Upgrade to Pro to download PDF!'); navigate('settings'); return }
    downloadTextAsPDF(content, `${chapter} — Formula Sheet`, subject, chapter)
    toast.success(`Downloading with ${examConfig?.name} watermark!`)
  }

  return (
    <PremiumGate featureName="Premium Formula Sheets" description="Access concise, high-yield formula sheets for rapid revision.">
      <div className="page-body" style={{ maxWidth: 1000 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>⚗️ {examConfig?.name} Formula & Concept Sheets</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>AI-generated high-yield formula sheets for {examConfig?.name}. Pro users can download watermark-free PDFs.</p>
      </div>

      <QueryLimitBanner />

      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto auto', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>SUBJECT</label>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {subjectsList.map(s => (
                <button key={s} onClick={() => { setSubject(s); setChapter('') }} style={{
                  padding: '0.4rem 0.85rem', borderRadius: 8, fontSize: '0.82rem', cursor: 'pointer',
                  border: `1px solid ${subject === s ? COLORS[s] || 'var(--accent)' : 'var(--border)'}`,
                  background: subject === s ? `${COLORS[s] || 'var(--accent)'}20` : 'var(--bg-secondary)',
                  color: subject === s ? (COLORS[s] || 'var(--accent)') : 'var(--text-primary)',
                  fontWeight: subject === s ? 700 : 500
                }}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>CHAPTER</label>
            <select className="select" value={chapter} onChange={e => setChapter(e.target.value)} style={{ width: '100%' }}>
              <option value="">Select chapter...</option>
              {chaptersList.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <button className="btn btn-primary" onClick={generate} disabled={loading || !chapter} style={{ height: 44 }}>
            {loading ? <><span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> Generating...</> : <><Zap size={15} /> Generate</>}
          </button>
          <button className="btn btn-secondary" onClick={download} disabled={!content} style={{ height: 44, position: 'relative' }}>
            {plan === 'free' ? <Lock size={14} /> : <Download size={14} />} PDF
            {plan === 'free' && <span style={{ position: 'absolute', top: -8, right: -8, background: 'var(--accent)', color: '#fff', fontSize: '0.6rem', padding: '1px 5px', borderRadius: 999, fontWeight: 700 }}>PRO</span>}
          </button>
        </div>
      </div>

      {loading && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {[100, 80, 90, 70, 85, 60].map((w, i) => <div key={i} className="skeleton" style={{ height: 18, width: `${w}%`, borderRadius: 6 }} />)}
          </div>
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>⚡ Generating formula sheet...</div>
        </div>
      )}

      {content && !loading && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className={`badge ${subject === 'Physics' ? 'badge-physics' : subject === 'Chemistry' ? 'badge-chemistry' : 'badge-maths'}`}>{subject}</span>
              <span style={{ fontWeight: 700 }}>{chapter}</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={download}>
              {plan === 'free' ? <><Lock size={13} /> Pro Only</> : <><Download size={13} /> Download PDF</>}
            </button>
          </div>
          <div id="formula-content" className="card" style={{ padding: '2rem', position: 'relative' }}>
            <div className="pdf-watermark">JEE GENIUS AI</div>
            <div style={{ position: 'relative', zIndex: 1, lineHeight: 1.9, fontSize: '0.93rem' }}>
              <ReactMarkdown components={{
                h2: ({ children }) => <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.25rem', margin: '1.5rem 0 0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>{children}</h2>,
                h3: ({ children }) => <h3 style={{ color: COLORS[subject], fontSize: '1rem', margin: '1.1rem 0 0.5rem', fontWeight: 700 }}>{children}</h3>,
                strong: ({ children }) => <strong style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                code: ({ children }) => <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(6,182,212,0.12)', color: '#06b6d4', padding: '3px 8px', borderRadius: 6 }}>{children}</code>,
                ul: ({ children }) => <ul style={{ paddingLeft: '1.5rem', margin: '0.5rem 0' }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>{children}</li>,
                p: ({ children }) => <p style={{ margin: '0.5rem 0', color: 'var(--text-secondary)' }}>{children}</p>,
              }}>{content}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      {!content && !loading && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>⚗️</div>
          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>Select a subject & chapter</div>
          <div style={{ fontSize: '0.85rem' }}>AI generates complete formula sheets — PDF download available on Pro plan</div>
        </div>
      )}
    </div>
      </PremiumGate>
  )
}
