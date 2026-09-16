import { useState, useEffect } from 'react'
import { useApp } from '../App'
import { analyzePYQPattern, canQuery } from '../utils/aiCore'
import { downloadTextAsPDF } from '../utils/pdfExport'
import QueryLimitBanner from '../components/QueryLimitBanner'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { Download, Zap, BarChart3, TrendingUp, AlertCircle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { getSubjectsForExam, getChaptersForSubject } from '../utils/chapters'

const COLORS = {
  Physics: '#3b82f6',
  Chemistry: '#10b981',
  Mathematics: '#f59e0b',
  Biology: '#10b981',
  'General Ability (GAT)': '#f59e0b'
}
const PIE_COLORS = ['#0d9488','#06b6d4','#f59e0b','#ef4444','#14b8a6','#10b981','#ec4899']

// Static weightage data for visualization
const STATIC_DATA = {
  Physics: [
    { chapter: 'Mechanics', mains: 3.2, advanced: 4.1 },
    { chapter: 'Electrostatics', mains: 2.8, advanced: 3.2 },
    { chapter: 'Modern Physics', mains: 2.5, advanced: 2.0 },
    { chapter: 'Optics', mains: 2.1, advanced: 2.4 },
    { chapter: 'Thermodynamics', mains: 1.8, advanced: 2.1 },
    { chapter: 'SHM', mains: 1.5, advanced: 1.8 },
  ],
  Chemistry: [
    { chapter: 'Organic Chem', mains: 4.2, advanced: 5.0 },
    { chapter: 'Mole Concept', mains: 2.8, advanced: 2.5 },
    { chapter: 'Ionic Eq.', mains: 2.4, advanced: 2.2 },
    { chapter: 'Electrochemistry', mains: 2.1, advanced: 1.8 },
    { chapter: 'Atomic Structure', mains: 1.8, advanced: 1.5 },
    { chapter: 'Coordination', mains: 1.6, advanced: 2.0 },
  ],
  Mathematics: [
    { chapter: 'Calculus', mains: 5.2, advanced: 6.1 },
    { chapter: 'Coord. Geometry', mains: 3.8, advanced: 3.5 },
    { chapter: 'Algebra', mains: 3.2, advanced: 3.8 },
    { chapter: 'Vectors & 3D', mains: 2.5, advanced: 3.0 },
    { chapter: 'Probability', mains: 2.1, advanced: 2.2 },
    { chapter: 'Trigonometry', mains: 1.8, advanced: 1.5 },
  ],
  Biology: [
    { chapter: 'Human Physiology', mains: 5.5, advanced: 6.2 },
    { chapter: 'Genetics & Evolution', mains: 4.8, advanced: 5.1 },
    { chapter: 'Ecology', mains: 3.5, advanced: 4.0 },
    { chapter: 'Plant Physiology', mains: 3.2, advanced: 3.8 },
    { chapter: 'Biotechnology', mains: 2.8, advanced: 3.2 },
    { chapter: 'Cell Biology', mains: 2.4, advanced: 2.8 }
  ],
  'General Ability (GAT)': [
    { chapter: 'English Grammar', mains: 4.5, advanced: 5.0 },
    { chapter: 'Indian History', mains: 3.8, advanced: 4.2 },
    { chapter: 'Geography', mains: 3.2, advanced: 3.6 },
    { chapter: 'General Science', mains: 3.0, advanced: 3.5 },
    { chapter: 'Current Affairs', mains: 2.8, advanced: 3.2 }
  ]
}

const QUESTION_TYPES = [
  { name: 'Single Correct', value: 40, color: '#0d9488' },
  { name: 'Multiple Correct', value: 25, color: '#10b981' },
  { name: 'Integer Type', value: 20, color: '#f59e0b' },
  { name: 'Matrix Match', value: 15, color: '#ef4444' },
]

export default function PYQAnalyzer() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  
  const subjectsList = getSubjectsForExam(selectedExam)
  const [subject, setSubject] = useState(subjectsList[0] || 'Physics')
  const [chapter, setChapter] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const newSubs = getSubjectsForExam(selectedExam)
    setSubject(newSubs[0] || 'Physics')
    setChapter('')
    setContent('')
  }, [selectedExam])

  const chaptersList = getChaptersForSubject(selectedExam, subject)

  // Load cached PYQ analysis when changing chapter or exam
  useEffect(() => {
    if (!chapter) {
      setContent('')
      return
    }
    const cached = localStorage.getItem(`jg_pyq_analysis_${selectedExam}_${subject}_${chapter}`)
    if (cached) setContent(cached)
    else setContent('')
  }, [selectedExam, subject, chapter])

  const analyze = async () => {
    if (!chapter) { toast.error('Select a chapter'); return }
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro for unlimited queries.'); navigate('settings'); return }
    setLoading(true); setContent('')
    try {
      const result = await analyzePYQPattern(subject, `${chapter} (${examConfig?.name})`, selectedExam)
      setContent(result)
      localStorage.setItem(`jg_pyq_analysis_${selectedExam}_${subject}_${chapter}`, result)
      toast.success('PYQ analysis complete!')
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  const download = () => {
    if (!content) return
    downloadTextAsPDF(content, `${chapter} — PYQ Analysis`, subject, chapter)
    toast.success('Downloading analysis PDF...')
  }

  const chartData = STATIC_DATA[subject] || STATIC_DATA.Physics

  return (
    <div className="page-body" style={{ maxWidth: 1100 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>📊 {examConfig?.name} PYQ Pattern Analyzer</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>10 years of {examConfig?.name} patterns analyzed. Know exactly what high-weightage topics to master.</p>
      </div>

      <QueryLimitBanner />

      {/* Overview charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '1rem' }}>
            📈 Chapter Weightage — {subject} (avg. questions per exam)
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            {subjectsList.map(s => (
              <button key={s} onClick={() => setSubject(s)} style={{
                padding: '0.3rem 0.8rem', borderRadius: 8, border: `1px solid ${subject === s ? COLORS[s] || 'var(--accent)' : 'var(--border)'}`,
                background: subject === s ? `${COLORS[s] || 'var(--accent)'}20` : 'transparent',
                color: subject === s ? COLORS[s] || 'var(--accent)' : 'var(--text-secondary)',
                cursor: 'pointer', fontSize: '0.8rem', fontWeight: subject === s ? 700 : 400,
              }}>{s}</button>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <XAxis dataKey="chapter" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.82rem' }}
                labelStyle={{ color: '#f1f5f9', fontWeight: 600 }}
              />
              <Bar dataKey="mains" name="Paper 1 / Session 1" fill="#0d9488" radius={[4,4,0,0]} />
              <Bar dataKey="advanced" name="Paper 2 / Advanced" fill="#8b5cf6" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: '#0d9488' }} /> High Yield Topics
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: '#8b5cf6' }} /> High Difficulty
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '1rem' }}>🎯 Question Types</div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={QUESTION_TYPES} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={4} dataKey="value">
                {QUESTION_TYPES.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#13131f', border: '1px solid rgba(13,148,136,0.3)', borderRadius: 10, fontSize: '0.82rem' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
            {QUESTION_TYPES.map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.color }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{t.name}</span>
                </div>
                <span style={{ fontWeight: 700, color: t.color }}>{t.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Deep Analysis */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '0.95rem' }}>🤖 AI Deep Analysis for Specific Chapter</div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr auto auto', gap: '1rem', alignItems: 'end' }}>
          <div>
            <select className="input" value={chapter} onChange={e => setChapter(e.target.value)}>
              <option value="">Select Chapter for AI Analysis...</option>
              {chaptersList.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" onClick={analyze} disabled={loading || !chapter} style={{ height: 44 }}>
            {loading ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Analyzing...</> : <><Zap size={16} /> Analyze</>}
          </button>
          <button className="btn btn-secondary" onClick={download} disabled={!content} style={{ height: 44 }}>
            <Download size={16} /> PDF
          </button>
        </div>
      </div>

      {loading && (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          {[90,70,85,60,75,80].map((w,i) => <div key={i} className="skeleton" style={{ height: 18, width: `${w}%`, borderRadius: 6, marginBottom: 12 }} />)}
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem' }}>⚡ Analyzing 10 years of JEE PYQs...</div>
        </div>
      )}

      {content && !loading && (
        <div className="card" style={{ padding: '2rem', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <TrendingUp size={18} style={{ color: 'var(--accent)' }} />
              <span style={{ fontWeight: 700 }}>PYQ Analysis: {chapter}</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={download}><Download size={14} /> Download</button>
          </div>
          <div className="pdf-watermark">JEE GENIUS AI</div>
          <div style={{ position: 'relative', zIndex: 1, lineHeight: 1.9, fontSize: '0.93rem' }}>
            <ReactMarkdown
              components={{
                h2: ({ children }) => <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.25rem', margin: '1.5rem 0 0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>{children}</h2>,
                h3: ({ children }) => <h3 style={{ color: COLORS[subject], fontSize: '1rem', margin: '1.2rem 0 0.5rem', fontWeight: 700 }}>{children}</h3>,
                strong: ({ children }) => <strong style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                code: ({ children }) => <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(6,182,212,0.12)', color: '#06b6d4', padding: '2px 7px', borderRadius: 5 }}>{children}</code>,
                table: ({ children }) => <table style={{ width: '100%', borderCollapse: 'collapse', margin: '1rem 0', fontSize: '0.88rem' }}>{children}</table>,
                th: ({ children }) => <th style={{ background: 'var(--bg-secondary)', padding: '0.5rem 0.75rem', textAlign: 'left', color: 'var(--accent)', fontWeight: 700, border: '1px solid var(--border)' }}>{children}</th>,
                td: ({ children }) => <td style={{ padding: '0.45rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{children}</td>,
                ul: ({ children }) => <ul style={{ paddingLeft: '1.5rem', margin: '0.5rem 0' }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>{children}</li>,
                p: ({ children }) => <p style={{ margin: '0.5rem 0', color: 'var(--text-secondary)' }}>{children}</p>,
              }}
            >{content}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  )
}
