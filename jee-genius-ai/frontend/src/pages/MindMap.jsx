import { useState, useEffect } from 'react'
import PremiumGate from '../components/PremiumGate'
import { useApp } from '../App'
import { generateMindMap, canQuery } from '../utils/aiCore'
import { downloadElementAsPDF } from '../utils/pdfExport'
import QueryLimitBanner from '../components/QueryLimitBanner'
import toast from 'react-hot-toast'
import { Zap, GitBranch, RefreshCw, Download } from 'lucide-react'
import { ShareButton } from '../components/ShareModal'

import { InlineMathText } from '../components/MathRenderer'
import { EXAM_SYLLABUS } from '../utils/chapters'

function MindMapNode({ node, depth = 0 }) {
  const isCenter = depth === 0
  const isBranch = depth === 1
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.5rem',
    }}>
      <div
        className={`mindmap-node ${isCenter ? 'mindmap-center' : isBranch ? 'mindmap-branch' : 'mindmap-leaf'}`}
        style={isBranch ? { borderColor: node.color, color: node.color } : {}}
      >
        <InlineMathText text={isCenter ? node.center : node.name} />
      </div>
      {node.leaves && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', justifyContent: 'center', maxWidth: 260 }}>
          {node.leaves.map((leaf, i) => (
            <span key={i} className="mindmap-node mindmap-leaf">
              <InlineMathText text={leaf} />
            </span>
          ))}
        </div>
      )}
      {node.branches && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', width: '100%', maxWidth: 1000, marginTop: '1rem' }}>
          {node.branches.map((branch, i) => (
            <div key={i} style={{
              background: 'var(--bg-card)',
              border: `1px solid ${branch.color}40`,
              borderRadius: 16,
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.6rem',
            }}>
              <div className="mindmap-node mindmap-branch" style={{ borderColor: branch.color, color: branch.color, width: '100%', textAlign: 'center' }}>
                <InlineMathText text={branch.name} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', justifyContent: 'center' }}>
                {branch.leaves?.map((leaf, j) => (
                  <span key={j} className="mindmap-node mindmap-leaf" style={{ fontSize: '0.75rem' }}>
                    <InlineMathText text={leaf} />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function MindMap() {
  const { user, navigate, selectedExam, examConfig } = useApp()
  const plan = user?.plan || 'free'
  const [topic, setTopic] = useState('')
  const [mapData, setMapData] = useState(null)
  const [loading, setLoading] = useState(false)

  const syllabus = EXAM_SYLLABUS[selectedExam] || EXAM_SYLLABUS.jee_main
  const mapStorageKey = `jg_mindmap_${selectedExam || 'jee_main'}`

  // Restore cached mind map when switching target exam
  useEffect(() => {
    try {
      const raw = localStorage.getItem(mapStorageKey)
      if (raw && (raw.includes('GEMINI_API_KEY') || raw.includes('Topic: You are JEE Genius AI'))) {
        localStorage.removeItem(mapStorageKey)
        setTopic('')
        setMapData(null)
        return
      }
      const cached = JSON.parse(raw || 'null')
      if (cached?.mapData && typeof cached.mapData === 'object') {
        setTopic(cached.topic || '')
        setMapData(cached.mapData)
      } else {
        setTopic('')
        setMapData(null)
      }
    } catch {
      localStorage.removeItem(mapStorageKey)
      setTopic('')
      setMapData(null)
    }
  }, [selectedExam, mapStorageKey])

  const generate = async (customTopic) => {
    const t = customTopic || topic.trim()
    if (!t) { toast.error('Enter or select a topic'); return }
    if (!canQuery(plan)) { toast.error('Daily limit reached! Upgrade to Pro.'); navigate('settings'); return }
    setLoading(true); setMapData(null)
    try {
      const result = await generateMindMap(t, selectedExam)
      setMapData(result)
      localStorage.setItem(mapStorageKey, JSON.stringify({ topic: t, mapData: result }))
      toast.success('Mind map generated!')
    } catch (e) {
      toast.error(e.message === 'OWNER_KEY_MISSING' ? 'AI is being set up.' : e.message)
    } finally { setLoading(false) }
  }

  const download = async () => {
    if (!mapData) { toast.error('Generate a mind map first'); return }
    if (plan === 'free') { toast.error('Upgrade to Pro to download PDF!'); navigate('settings'); return }
    toast.success(`Exporting ${examConfig?.name} Mind Map PDF...`)
    await downloadElementAsPDF('mindmap-export-card', `${topic} — Mind Map.pdf`, {
      orientation: 'landscape',
      title: `${topic} — Mind Map`,
      fitToPage: true,
      subject: topic
    })
  }

  return (
    <PremiumGate featureName="Visual Mind Maps" description="Visual breakdown of JEE chapters into high-yield interactive concept trees.">
      <div className="page-body" style={{ maxWidth: 1100 }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: '1.5rem', fontWeight: 800 }}>🧠 {examConfig?.name} Visual Mind Maps</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>Visual breakdown of any {examConfig?.name} chapter into core subtopics, branches, and concepts.</p>
        </div>

        <QueryLimitBanner />

        {/* Input */}
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <select
              className="input"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              style={{ flex: 1, minWidth: 260 }}
            >
              <option value="">Select a {examConfig?.shortName} chapter...</option>
              {Object.entries(syllabus).map(([subj, chapters]) => (
                <optgroup key={subj} label={subj}>
                  {chapters.map(ch => <option key={ch} value={ch}>{ch}</option>)}
                </optgroup>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => generate()} disabled={loading || !topic} style={{ height: 46 }}>
              {loading ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Mapping...</> : <><GitBranch size={16} /> Generate Mind Map</>}
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
              <div className="spinner" />
            </div>
            <div style={{ fontSize: '0.95rem' }}>⚡ Generating visual mind map for <strong style={{ color: 'var(--accent)' }}>{topic}</strong>...</div>
          </div>
        )}

        {/* Mind Map Display */}
        {mapData && !loading && (
          <div id="mindmap-export-card" className="card" style={{ padding: '2rem', overflow: 'auto' }}>
            {/* Header for Display & PDF Export */}
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.5rem', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <img src="/logo.png" alt="Logo" style={{ width: 24, height: 24, objectFit: 'contain' }} />
                  <span style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '1.15rem', color: 'var(--accent)' }}>
                    {examConfig?.name || 'JEE GENIUS AI'}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>• Visual Mind Map</span>
                </div>
                <div className="no-pdf" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <ShareButton 
                    title={`${topic} — Visual Mind Map`}
                    text={`🧠 Visualizing ${topic} for ${examConfig?.name} in 1 diagram! Check out this interactive concept tree on JEE Genius AI:`}
                    chapter={topic}
                    examName={examConfig?.name}
                  />
                  <button className="btn btn-secondary btn-sm" onClick={() => generate(topic)}>
                    <RefreshCw size={14} /> Regenerate
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={download}>
                    <Download size={14} /> Download PDF
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
              {/* Center node */}
              <div style={{
                background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                color: '#fff',
                padding: '1rem 2.5rem',
                borderRadius: 999,
                fontFamily: 'Space Grotesk',
                fontWeight: 800,
                fontSize: '1.2rem',
                boxShadow: '0 0 30px var(--accent-glow)',
                textAlign: 'center',
              }}>
                <InlineMathText text={mapData.center} />
              </div>

              {/* Connector line */}
              <div style={{ width: 2, height: 30, background: 'linear-gradient(to bottom, var(--accent), transparent)' }} />

              {/* Branches */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', width: '100%' }}>
                {mapData.branches?.map((branch, i) => (
                  <div key={i} style={{
                    background: 'var(--bg-secondary)',
                    border: `2px solid ${branch.color || 'var(--accent)'}`,
                    borderRadius: 16,
                    padding: '1.25rem',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${branch.color}30` }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
                  >
                    <div style={{
                      fontFamily: 'Space Grotesk',
                      fontWeight: 700,
                      color: branch.color || 'var(--accent)',
                      marginBottom: '0.75rem',
                      fontSize: '0.95rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: branch.color || 'var(--accent)' }} />
                      <InlineMathText text={branch.name} />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {branch.leaves?.map((leaf, j) => (
                        <span key={j} style={{
                          background: `${branch.color || 'var(--accent)'}15`,
                          border: `1px solid ${branch.color || 'var(--accent)'}30`,
                          color: 'var(--text-secondary)',
                          padding: '0.2rem 0.6rem',
                          borderRadius: 999,
                          fontSize: '0.75rem',
                        }}>
                          <InlineMathText text={leaf} />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!mapData && !loading && (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🧠</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Select any {examConfig?.name} chapter</div>
            <div style={{ fontSize: '0.85rem' }}>AI instantly builds a high-yield visual mind map with core subtopics and branches.</div>
          </div>
        )}
      </div>
    </PremiumGate>
  )
}
