import { useState, useEffect, useCallback } from 'react'
import { ShieldAlert, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * AntiScreenshotShield
 * Multi-tiered content protection & anti-screenshot shield:
 * 1. Blur/Focus detection: Shrouds the viewport when Snipping Tool (Win+Shift+S), app-switchers, or capture overlays activate.
 * 2. PrintScreen / shortcut interceptor: Wipes system clipboard and prevents Print/Save/Inspect.
 * 3. Contextmenu & text selection protection.
 * 4. CSS print-media blanking.
 */
export default function AntiScreenshotShield({ user }) {
  const [isShrouded, setIsShrouded] = useState(false)
  const [shroudReason, setShroudReason] = useState('blur')

  // Clear system clipboard to neutralize captured bitmaps
  const wipeClipboard = useCallback(() => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('').catch(() => {})
      }
    } catch {
      // Ignore clipboard permission errors
    }
  }, [])

  useEffect(() => {
    // ── 1. Window Blur & Visibility Change (Snipping Tool / App Switcher) ──
    const handleBlur = () => {
      // Snipping Tool (Win+Shift+S) and screenshot overlays steal OS focus instantly.
      // Immediately cover the DOM with a blackout shield before the bitmap can be captured.
      setShroudReason('blur')
      setIsShrouded(true)
      wipeClipboard()
    }

    const handleFocus = () => {
      // When user clicks back into window, remove shroud smoothly
      setIsShrouded(false)
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setShroudReason('blur')
        setIsShrouded(true)
        wipeClipboard()
      } else {
        setIsShrouded(false)
      }
    }

    // ── 2. Keyboard Interception (PrintScreen, Ctrl+P, Ctrl+S, Inspect) ──
    const handleKeyDown = (e) => {
      // PrintScreen key (any platform)
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault()
        wipeClipboard()
        setShroudReason('printscreen')
        setIsShrouded(true)
        toast.error('⚠️ Screenshot blocked: Screen capture is prohibited on JEE Genius AI.')
        return
      }

      // Ctrl/Cmd + P (Print / Save as PDF)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault()
        toast.error('⚠️ Printing is disabled to protect study content.')
        return
      }

      // Ctrl/Cmd + S (Save Page)
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault()
        return
      }

      // Ctrl/Cmd + U (View Page Source)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault()
        return
      }

      // F12 or Ctrl/Cmd + Shift + I/J/C (DevTools inspect)
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key))
      ) {
        e.preventDefault()
        toast.error('⚠️ Developer tools are disabled in student exam mode.')
        return
      }
    }

    // Keyup for PrintScreen fallback
    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        wipeClipboard()
      }
    }

    // ── 3. Right-Click Context Menu Prevention ──
    const handleContextMenu = (e) => {
      // Prevent context menu on images, question cards, and test interfaces
      if (
        e.target.closest('.card') ||
        e.target.closest('.mock-container') ||
        e.target.closest('.chat-bubble') ||
        e.target.tagName === 'IMG' ||
        e.target.tagName === 'CANVAS'
      ) {
        e.preventDefault()
      }
    }

    window.addEventListener('blur', handleBlur)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('keydown', handleKeyDown, { capture: true })
    window.addEventListener('keyup', handleKeyUp, { capture: true })
    document.addEventListener('contextmenu', handleContextMenu)

    return () => {
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('keydown', handleKeyDown, { capture: true })
      window.removeEventListener('keyup', handleKeyUp, { capture: true })
      document.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [wipeClipboard])

  if (!isShrouded) return null

  return (
    <div
      className="screenshot-shroud"
      onClick={() => setIsShrouded(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Content Protected"
    >
      <div className="screenshot-shroud-card" onClick={(e) => e.stopPropagation()}>
        <div className="shroud-icon-ring">
          {shroudReason === 'printscreen' ? (
            <ShieldAlert size={36} color="var(--danger, #ef4444)" />
          ) : (
            <EyeOff size={36} color="var(--accent, #06b6d4)" />
          )}
        </div>

        <img
          src="/logo.png"
          alt="JEE Genius AI"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            objectFit: 'cover',
            margin: '0 auto 0.75rem',
            boxShadow: '0 0 16px rgba(6,182,212,0.4)',
            border: '1px solid rgba(6,182,212,0.3)',
            display: 'block'
          }}
        />

        <h3 style={{ fontFamily: 'Space Grotesk', fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem', color: '#fff' }}>
          {shroudReason === 'printscreen' ? 'Screenshot Prohibited' : 'Content Protected'}
        </h3>

        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 1.25rem' }}>
          {shroudReason === 'printscreen'
            ? 'Screen capture, recording, and screenshots are strictly disabled on JEE Genius AI to safeguard test integrity and study materials.'
            : 'Screen capture detected or application lost focus. Question content is hidden while screen recording tools or external windows are active.'}
        </p>

        {user?.email && (
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8,
            padding: '0.4rem 0.75rem',
            fontSize: '0.72rem',
            color: 'rgba(255,255,255,0.5)',
            marginBottom: '1.25rem',
            fontFamily: 'JetBrains Mono, monospace'
          }}>
            Protected Session: {user.email}
          </div>
        )}

        <button
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={() => setIsShrouded(false)}
        >
          Resume Study Session
        </button>
      </div>
    </div>
  )
}
