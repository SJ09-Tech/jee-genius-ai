import { useState, useEffect } from 'react'
import PremiumGate from '../components/PremiumGate'
import { useApp } from '../App'
import { generateFormulaSheet, canQuery } from '../utils/aiCore'
import { downloadElementAsPDF } from '../utils/pdfExport'
import QueryLimitBanner from '../components/QueryLimitBanner'
import MathRenderer from '../components/MathRenderer'
import toast from 'react-hot-toast'
import { Download, Zap, Lock } from 'lucide-react'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'
import { ShareButton } from '../components/ShareModal'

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
  const chaptersList = getChaptersForSubject(selectedExam, subject)
  const [chapter, setChapter] = useState(chaptersList[0] || '')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  // Reset selected subject when switching exams
  useEffect(() => {
    const newSubs = getSubjectsForExam(selectedExam)
    setSubject(newSubs[0] || 'Physics')
    setContent('')
  }, [selectedExam])

  // Auto-select first chapter when subject changes
  useEffect(() => {
    const chs = getChaptersForSubject(selectedExam, subject)
    if (chs.length > 0 && !chs.includes(chapter)) {
      setChapter(chs[0])
    }
  }, [subject, selectedExam])

  // Restore cached formula sheet when exam/subject/chapter changes
  useEffect(() => {
    const cacheKey = `jg_formula_${selectedExam}_${subject}_${chapter}`
    const cached = localStorage.getItem(cacheKey)
    if (cached && !cached.includes('Topic: You are JEE Genius AI') && !cached.includes('GEMINI_API_KEY')) {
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

  const download = async () => {
    if (!content) { toast.error('Generate a formula sheet first'); return }
    if (plan === 'free') { toast.error('Upgrade to Pro to download PDF!'); navigate('settings'); return }
    toast.success(`Exporting ${examConfig?.name} Formula Sheet PDF...`)
    await downloadElementAsPDF('formula-export-card', `${chapter} — Formula Sheet.pdf`, {
      title: `${chapter} — Formula Sheet`,
      subject,
      chapter
    })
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
        <div className="generator-toolbar-grid">
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>SUBJECT</label>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {subjectsList.map(s => (
                <button key={s} onClick={() => { setSubject(s) }} style={{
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
            <select className="input" value={chapter} onChange={e => setChapter(e.target.value)} style={{ width: '100%' }}>
              <option value="">Select Chapter...</option>
              {chaptersList.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <button className="btn btn-primary" onClick={generate} disabled={loading || !chapter} style={{ height: 44 }}>
            {loading ? <><span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> Generating...</> : <><Zap size={15} /> Generate Sheet</>}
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
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <ShareButton 
                title={`${chapter} — Formula Sheet`}
                subject={subject}
                chapter={chapter}
                examName={examConfig?.name}
              />
              <button className="btn btn-primary btn-sm" onClick={download}>
                {plan === 'free' ? <><Lock size={13} /> Pro Only</> : <><Download size={13} /> Download PDF</>}
              </button>
            </div>
          </div>
          <div id="formula-export-card" className="card" style={{ padding: '2rem', position: 'relative' }}>
            {/* Branded Header for PDF Export */}
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <img src="/logo.png" alt="Logo" style={{ width: 24, height: 24, objectFit: 'contain' }} />
                  <span style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.15rem', color: 'var(--accent)' }}>
                    {examConfig?.name || 'JEE GENIUS AI'}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Generated: {new Date().toLocaleDateString('en-IN')}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className={`badge ${subject === 'Physics' ? 'badge-physics' : subject === 'Chemistry' ? 'badge-chemistry' : 'badge-maths'}`}>{subject}</span>
                <span style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--text-primary)' }}>{chapter} — Formula Sheet</span>
              </div>
            </div>

            <div className="pdf-watermark">{examConfig?.name || 'JEE GENIUS AI'}</div>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <MathRenderer content={content} subject={subject} />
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
