import { useState } from 'react'
import { Share2, Copy, Check, MessageCircle, Send, X, ExternalLink, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

// Official SVG Brand Icons for high recognition & student trust
function WhatsAppIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
      <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.477-.15-.678.15-.2.301-.778.978-.954 1.179-.176.2-.351.226-.652.075-.301-.15-1.272-.469-2.424-1.496-.896-.799-1.501-1.786-1.677-2.087-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.176.201-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.678-1.631-.929-2.234-.244-.588-.493-.508-.678-.517l-.578-.01c-.2 0-.527.075-.803.376s-1.054 1.03-1.054 2.511 1.079 2.912 1.23 3.113c.15.201 2.124 3.243 5.146 4.549.719.311 1.281.497 1.719.636.723.23 1.381.198 1.901.12.579-.087 1.78-.728 2.031-1.431.251-.703.251-1.305.176-1.43-.075-.126-.276-.201-.577-.351zM12.04 2C6.54 2 2.08 6.46 2.08 11.96c0 1.83.49 3.55 1.34 5.03L2 22l5.16-1.35c1.43.78 3.06 1.22 4.88 1.22 5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.25c-1.58 0-3.05-.44-4.32-1.2l-.31-.18-3.06.8.82-2.98-.2-.32a8.21 8.21 0 0 1-1.26-4.41c0-4.57 3.72-8.29 8.29-8.29 4.57 0 8.29 3.72 8.29 8.29 0 4.57-3.72 8.29-8.29 8.29z"/>
    </svg>
  )
}

function TelegramIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
    </svg>
  )
}

function XTwitterIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  )
}

/**
 * Builds high-converting viral share text based on the active feature & user context
 */
export function buildShareMessage({ title, text, subject, chapter, scoreData, examName = 'JEE Main' }) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://jee-genius-ai.vercel.app'
  const shareUrl = `${baseUrl}?ref=study_share`

  if (scoreData) {
    const { scored, total, accuracy, subject: sub, chapter: ch } = scoreData
    return `🎯 *I just scored ${Math.round(scored)}/${total} (${accuracy}%) in ${ch || sub || 'Full Syllabus'} on JEE Genius AI!*\n\nThink you can beat my score? Attempt this official NTA-calibrated mock test for free:\n👉 ${shareUrl}`
  }

  if (chapter && subject) {
    return `⚡ *${chapter} (${subject}) — High-Yield ${examName} Revision*\n\nMaster all core formulas, IIT-JEE shortcuts, and NTA trap patterns instantly on JEE Genius AI (100% Free):\n👉 ${shareUrl}`
  }

  if (text) {
    return `${text}\n\n👉 Revise free on JEE Genius AI: ${shareUrl}`
  }

  return `🚀 *Level up your ${examName} prep with JEE Genius AI!*\n\nInstant high-yield formula sheets, interactive mind maps, PYQ analysis, and NTA CBT mock tests — completely free:\n👉 ${shareUrl}`
}

/**
 * ShareModal:
 * Premium modal with 1-click WhatsApp, Telegram, X, Native Share, and Clipboard Copy.
 */
export default function ShareModal({ isOpen, onClose, shareData = {} }) {
  const [copied, setCopied] = useState(false)
  if (!isOpen) return null

  const shareText = buildShareMessage(shareData)
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://jee-genius-ai.vercel.app'
  const shareUrl = `${baseUrl}?ref=study_share`

  const handleWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleXTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareData.title || 'JEE Genius AI Study Material',
          text: shareText,
          url: shareUrl
        })
        toast.success('Shared successfully!')
        onClose()
      } catch (err) {
        if (err.name !== 'AbortError') copyToClipboard()
      }
    } else {
      copyToClipboard()
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      toast.success('Share text & link copied to clipboard!')
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error('Failed to copy. Please select and copy manually.')
    }
  }

  return (
    <div 
      className="no-pdf"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(5, 5, 8, 0.82)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease-out'
      }}
    >
      <div 
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg-card, #121218)',
          border: '1px solid rgba(13, 148, 136, 0.35)',
          borderRadius: 18,
          maxWidth: 480,
          width: '100%',
          padding: '1.75rem',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(13, 148, 136, 0.15)',
          position: 'relative',
          animation: 'slideUp 0.22s ease-out'
        }}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border)',
            borderRadius: '50%',
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          aria-label="Close"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.4rem' }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.25), rgba(6, 182, 212, 0.25))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent)',
            border: '1px solid rgba(13, 148, 136, 0.4)'
          }}>
            <Share2 size={20} />
          </div>
          <div>
            <h3 style={{ fontFamily: 'Space Grotesk', fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
              Share with Study Group
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', margin: '0.1rem 0 0' }}>
              Help your friends ace {shareData.examName || 'JEE'} together
            </p>
          </div>
        </div>

        {/* Message Preview */}
        <div style={{
          marginTop: '1.25rem',
          marginBottom: '1.25rem',
          background: 'var(--bg-secondary, #0c0c12)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '0.85rem 1rem',
          fontSize: '0.82rem',
          lineHeight: 1.6,
          color: 'var(--text-secondary)',
          maxHeight: 120,
          overflowY: 'auto',
          whiteSpace: 'pre-line',
          position: 'relative'
        }}>
          {shareText}
        </div>

        {/* 1-Click Viral Channels Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
          {/* WhatsApp */}
          <button
            onClick={handleWhatsApp}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.6rem',
              padding: '0.8rem 1rem',
              borderRadius: 12,
              background: '#25D366',
              color: '#ffffff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
              boxShadow: '0 4px 14px rgba(37, 211, 102, 0.35)'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <WhatsAppIcon size={20} /> WhatsApp
          </button>

          {/* Telegram */}
          <button
            onClick={handleTelegram}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.6rem',
              padding: '0.8rem 1rem',
              borderRadius: 12,
              background: '#229ED9',
              color: '#ffffff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
              boxShadow: '0 4px 14px rgba(34, 158, 217, 0.35)'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <TelegramIcon size={20} /> Telegram
          </button>

          {/* X (Twitter) */}
          <button
            onClick={handleXTwitter}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.55rem',
              padding: '0.75rem 1rem',
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.06)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              fontWeight: 600,
              fontSize: '0.84rem',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)'}
          >
            <XTwitterIcon size={16} /> Post on X
          </button>

          {/* Native OS Share Sheet */}
          <button
            onClick={handleNativeShare}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.55rem',
              padding: '0.75rem 1rem',
              borderRadius: 12,
              background: 'rgba(13, 148, 136, 0.12)',
              color: 'var(--accent)',
              border: '1px solid rgba(13, 148, 136, 0.35)',
              fontWeight: 600,
              fontSize: '0.84rem',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(13, 148, 136, 0.22)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(13, 148, 136, 0.12)'}
          >
            <Share2 size={16} /> More Options
          </button>
        </div>

        {/* Copy Link / Full Message Button */}
        <button
          onClick={copyToClipboard}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.75rem 1rem',
            borderRadius: 12,
            background: copied ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255, 255, 255, 0.04)',
            color: copied ? 'var(--success)' : 'var(--text-secondary)',
            border: `1px solid ${copied ? 'rgba(16, 185, 129, 0.4)' : 'var(--border)'}`,
            fontWeight: 600,
            fontSize: '0.84rem',
            cursor: 'pointer',
            transition: 'all 0.18s ease'
          }}
        >
          {copied ? <><Check size={16} /> Copied to Clipboard!</> : <><Copy size={16} /> Copy Message & Link</>}
        </button>
      </div>
    </div>
  )
}

/**
 * ShareButton:
 * A clean, drop-in button that opens the ShareModal on click.
 */
export function ShareButton({ 
  title, 
  text, 
  subject, 
  chapter, 
  scoreData, 
  examName,
  variant = 'secondary', 
  size = 'sm', 
  label = 'Share',
  className = '',
  style = {}
}) {
  const [open, setOpen] = useState(false)

  const btnClass = variant === 'primary' 
    ? 'btn btn-primary' 
    : variant === 'ghost' 
    ? 'btn btn-ghost' 
    : 'btn btn-secondary'

  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''

  return (
    <>
      <button
        type="button"
        className={`${btnClass} ${sizeClass} no-pdf ${className}`}
        onClick={() => setOpen(true)}
        title="Share with study group"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', ...style }}
      >
        <Share2 size={size === 'sm' ? 14 : 16} />
        {label && <span>{label}</span>}
      </button>

      <ShareModal 
        isOpen={open} 
        onClose={() => setOpen(false)} 
        shareData={{ title, text, subject, chapter, scoreData, examName }} 
      />
    </>
  )
}
