/**
 * ===============================================================================
 * JEE GENIUS AI — PWA INSTALL PROMPT CONTROLLER (InstallPrompt.jsx)
 * ===============================================================================
 * FOUNDER'S GUIDE TO THIS COMPONENT:
 * - What is a PWA (Progressive Web App)?
 *   Normally, to put an app on an Android phone, you have to build an APK, pay
 *   Google ₹2,500 ($25) for a developer account, and wait days for approval.
 * - With a PWA, any student visiting your website on Chrome or Safari can click
 *   "Install App" or "Add to Home Screen".
 * - It creates an authentic app icon on their phone's home screen, opens in full
 *   screen without the browser URL bar, and feels just like an app downloaded
 *   from the Google Play Store!
 * - This component handles:
 *   1. Android / Chrome: Uses the official `beforeinstallprompt` browser event.
 *   2. iOS / Safari: Shows a simple 2-step instruction (Share -> Add to Home Screen).
 * ===============================================================================
 */

import { useState, useEffect } from 'react'
import { Download, X, Smartphone, CheckCircle, Share } from 'lucide-react'

// Global reference so any button in the app can trigger installation
let deferredPrompt = null

export default function InstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // 1. Detect if the app is already installed and running standalone
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
    if (isStandalone) {
      setIsInstalled(true)
      return
    }

    // 2. Check if student already dismissed the prompt recently
    const dismissedTime = localStorage.getItem('jg_pwa_dismissed')
    const now = Date.now()
    if (dismissedTime && now - parseInt(dismissedTime) < 3 * 24 * 60 * 60 * 1000) {
      // Dismissed within last 3 days
      return
    }

    // 3. Detect iOS devices (iPhone/iPad)
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !window.MSStream
    if (isAppleDevice) {
      setIsIOS(true)
      // Show prompt after 4 seconds on iOS if not standalone
      const timer = setTimeout(() => setShowPrompt(true), 4000)
      return () => clearTimeout(timer)
    }

    // 4. Listen for Chrome/Android `beforeinstallprompt` event
    const handleBeforeInstall = (e) => {
      e.preventDefault()
      deferredPrompt = e
      // Delay showing the prompt so the student has a chance to see the page first
      setTimeout(() => setShowPrompt(true), 3000)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // Listen for successful installation
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true)
      setShowPrompt(false)
      deferredPrompt = null
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setIsInstalled(true)
      setShowPrompt(false)
    }
    deferredPrompt = null
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    localStorage.setItem('jg_pwa_dismissed', Date.now().toString())
  }

  if (isInstalled || !showPrompt) return null

  return (
    <aside 
      className="pwa-install-banner" 
      aria-label="Install JEE Genius App"
      style={{
        position: 'fixed',
        bottom: 'calc(70px + env(safe-area-inset-bottom, 0px))',
        left: '1rem',
        right: '1rem',
        maxWidth: 460,
        margin: '0 auto',
        zIndex: 96,
        background: 'rgba(18, 18, 30, 0.96)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(6, 182, 212, 0.4)',
        borderRadius: 16,
        padding: '1rem 1.15rem',
        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.6), 0 0 24px rgba(6, 182, 212, 0.15)',
        animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
        <img 
          src="/logo-192.png" 
          alt="JEE Genius AI App Icon" 
          style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', flexShrink: 0, boxShadow: '0 0 12px rgba(6,182,212,0.4)' }}
        />
        
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '0.92rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            Install JEE Genius AI
            <span style={{ fontSize: '0.65rem', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '1px 6px', borderRadius: 999, fontWeight: 700 }}>
              FAST PWA
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
            {isIOS ? 'Install on home screen for full-screen study' : 'Add to Home Screen for 1-tap fast access'}
          </div>
        </div>

        <button 
          onClick={handleDismiss}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          aria-label="Dismiss install banner"
        >
          <X size={18} />
        </button>
      </div>

      {isIOS ? (
        <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.85rem', background: 'rgba(255,255,255,0.04)', borderRadius: 10, fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Share size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>Tap <strong>Share</strong> in Safari, then select <strong>"Add to Home Screen"</strong></span>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.75rem' }}>
          <button 
            className="btn btn-primary btn-sm" 
            onClick={handleInstallClick}
            style={{ flex: 1, justifyContent: 'center', fontWeight: 700, fontSize: '0.82rem' }}
          >
            <Download size={15} /> Install App Free
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={handleDismiss}
            style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}
          >
            Later
          </button>
        </div>
      )}
    </aside>
  )
}

/**
 * Helper function for triggering PWA install from any button in the app (e.g., Sidebar or Settings)
 */
export async function triggerManualInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    deferredPrompt = null
    return outcome === 'accepted'
  }
  return false
}
