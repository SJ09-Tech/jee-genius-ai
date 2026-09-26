// PDF Export utility with JEE Genius AI watermark and high-precision KaTeX math rendering
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { WATERMARK_DATA_URI } from '../assets/watermarkBase64'

export function getActiveExamBrand() {
  const examId = typeof window !== 'undefined' ? localStorage.getItem('jg_selected_exam') : 'jee_main'
  const map = {
    jee_main: 'JEE GENIUS AI',
    jee_adv: 'JEE ADVANCED GENIUS',
    neet: 'NEET GENIUS AI',
    bitsat: 'BITSAT GENIUS'
  }
  return map[examId] || 'JEE GENIUS AI'
}

/**
 * Converts raw LaTeX commands and math syntax into clean readable mathematical text.
 * Used as a reliable fallback so unparsed strings like \frac, \omega, \vec never appear raw.
 */
export function latexToCleanMath(text) {
  if (!text || typeof text !== 'string') return ''
  let s = text

  // Fractions: \frac{a}{b} -> (a) / (b)
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1) / ($2)')
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1) / ($2)') // 2nd pass for nested

  // Square roots: \sqrt{x} -> √(x)
  s = s.replace(/\\sqrt(?:\[.*?\])?\{([^{}]+)\}/g, '√($1)')

  // Vectors: \vec{r} -> r⃗
  s = s.replace(/\\vec\{([^{}]+)\}/g, '$1⃗')
  // Hats: \hat{n} -> n̂
  s = s.replace(/\\hat\{([^{}]+)\}/g, '$1̂')

  // Common math symbols and Greek letters
  const map = [
    [/\\omega/g, 'ω'], [/\\Omega/g, 'Ω'],
    [/\\tau/g, 'τ'],
    [/\\alpha/g, 'α'],
    [/\\beta/g, 'β'],
    [/\\gamma/g, 'γ'], [/\\Gamma/g, 'Γ'],
    [/\\delta/g, 'δ'], [/\\Delta/g, 'Δ'],
    [/\\epsilon|\\varepsilon/g, 'ε'],
    [/\\theta/g, 'θ'], [/\\Theta/g, 'Θ'],
    [/\\lambda/g, 'λ'], [/\\Lambda/g, 'Λ'],
    [/\\mu/g, 'μ'],
    [/\\nu/g, 'ν'],
    [/\\pi/g, 'π'], [/\\Pi/g, 'Π'],
    [/\\rho/g, 'ρ'],
    [/\\sigma/g, 'σ'], [/\\Sigma/g, 'Σ'],
    [/\\phi|\\varphi/g, 'φ'], [/\\Phi/g, 'Φ'],
    [/\\psi/g, 'ψ'], [/\\Psi/g, 'Ψ'],
    [/\\eta/g, 'η'],
    [/\\times/g, '×'],
    [/\\cdot/g, '·'],
    [/\\div/g, '÷'],
    [/\\pm/g, '±'],
    [/\\mp/g, '∓'],
    [/\\approx/g, '≈'],
    [/\\propto/g, '∝'],
    [/\\leq/g, '≤'],
    [/\\geq/g, '≥'],
    [/\\neq/g, '≠'],
    [/\\infty/g, '∞'],
    [/\\int/g, '∫'],
    [/\\sum/g, 'Σ'],
    [/\\hbar/g, 'ℏ'],
    [/\\partial/g, '∂'],
    [/\\nabla/g, '∇'],
    [/\\degree/g, '°'],
    [/\\leftrightarrow/g, '↔'],
    [/\\rightarrow/g, '→'],
    [/\\leftarrow/g, '←'],
    [/\\text\{([^{}]+)\}/g, '$1'],
    [/\\mathrm\{([^{}]+)\}/g, '$1'],
    [/\\mathbf\{([^{}]+)\}/g, '$1'],
    [/\\sin/g, 'sin'],
    [/\\cos/g, 'cos'],
    [/\\tan/g, 'tan'],
    [/\\ln/g, 'ln'],
    [/\\log/g, 'log'],
  ]

  for (const [pattern, repl] of map) {
    s = s.replace(pattern, repl)
  }

  // Remove delimiter dollars
  s = s.replace(/\$\$/g, '')
  s = s.replace(/\$/g, '')

  return s
}

/**
 * Adds branded watermark, top strip, and footer with page number to each PDF page
 */
function stampPageDecorations(pdf, pageNum, totalPages, pageWidth, pageHeight) {
  const brand = getActiveExamBrand()
  pdf.saveGraphicsState()

  try {
    // Graphic Watermark centered on page with subtle opacity
    pdf.setGState(new pdf.GState({ opacity: 0.05 }))
    const wmWidth = Math.min(120, pageWidth * 0.45)
    const wmHeight = (602 / 673) * wmWidth
    const wmX = (pageWidth - wmWidth) / 2
    const wmY = (pageHeight - wmHeight) / 2
    pdf.addImage(WATERMARK_DATA_URI, 'PNG', wmX, wmY, wmWidth, wmHeight, undefined, 'FAST')
  } catch {
    // Fallback diagonal text watermark
    pdf.setGState(new pdf.GState({ opacity: 0.04 }))
    pdf.setFontSize(32)
    pdf.setTextColor(13, 148, 136)
    pdf.setFont('helvetica', 'bold')
    pdf.text(brand, pageWidth / 2, pageHeight / 2, { align: 'center', angle: 30 })
  }

  // Top accent bar
  pdf.setGState(new pdf.GState({ opacity: 0.9 }))
  pdf.setFillColor(13, 148, 136)
  pdf.rect(0, 0, pageWidth, 2, 'F')

  // Bottom footer divider line
  pdf.setGState(new pdf.GState({ opacity: 0.12 }))
  pdf.setDrawColor(255, 255, 255)
  pdf.setLineWidth(0.3)
  pdf.line(10, pageHeight - 9, pageWidth - 10, pageHeight - 9)

  // Bottom footer text
  pdf.setGState(new pdf.GState({ opacity: 0.65 }))
  pdf.setFontSize(7.5)
  pdf.setTextColor(148, 163, 184)
  pdf.setFont('helvetica', 'normal')

  // Left/Center footer: Copyright & brand
  pdf.text(
    `© ${new Date().getFullYear()} ${brand} | 100% Free AI JEE Platform`,
    12,
    pageHeight - 5
  )

  // Right footer: Page count
  pdf.text(
    `Page ${pageNum} of ${totalPages}`,
    pageWidth - 12,
    pageHeight - 5,
    { align: 'right' }
  )

  pdf.restoreGraphicsState()
}

/**
 * Finds optimal row in canvas to split a page without cutting an equation or text line in half
 */
function findCleanPageBreakRow(ctx, width, targetY, scanUpPx = 150) {
  const startY = Math.max(0, targetY - scanUpPx)
  try {
    const imageData = ctx.getImageData(0, startY, width, targetY - startY)
    const data = imageData.data
    const rowWidth = width * 4

    let bestRow = targetY
    let minVariance = Infinity

    // Sample across the middle 80% to avoid side card glow/borders
    const startX = Math.floor(width * 0.1)
    const endX = Math.floor(width * 0.9)

    // Scan backwards from targetY towards startY
    for (let y = (targetY - startY) - 1; y >= 0; y--) {
      const rowOffset = y * rowWidth
      let isDarkRow = true
      let rowLuminanceSum = 0

      for (let x = startX; x < endX; x += 8) {
        const idx = rowOffset + (x * 4)
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        // If brightness is greater than dark card background (~#121218), this row contains text/math
        if (r > 35 || g > 35 || b > 45) {
          isDarkRow = false
          rowLuminanceSum += (r + g + b)
        }
      }

      if (isDarkRow) {
        // Found a clean gap between paragraphs/formulas!
        return startY + y
      }

      if (rowLuminanceSum < minVariance) {
        minVariance = rowLuminanceSum
        bestRow = startY + y
      }
    }

    return bestRow
  } catch {
    return targetY
  }
}

/**
 * Primary High-Definition PDF Exporter for JEE Genius AI
 * Captures rendered HTML containing KaTeX formulas, SVGs, and styling,
 * slices multi-page documents smartly without cutting formulas,
 * and outputs a branded PDF with mathematical expressions as real symbols.
 */
export async function downloadElementAsPDF(elementId, filename = 'jee-genius-notes.pdf', options = {}) {
  const element = typeof elementId === 'string' ? document.getElementById(elementId) : elementId
  if (!element) {
    console.warn(`[PDF Export] Element '${elementId}' not found in DOM`)
    return false
  }

  // 1. Ensure KaTeX and custom webfonts are completely loaded
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready
    } catch {
      // Continue if fonts check is unavailable
    }
  }

  const orientation = options.orientation || 'portrait'
  const isLandscape = orientation === 'landscape'
  const isMindMap = options.fitToPage || elementId === 'mindmap-export-card' || (typeof elementId === 'object' && elementId?.id === 'mindmap-export-card')

  // 2. Capture high-resolution canvas snapshot of the rendered card
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#0a0a0f',
    useCORS: true,
    logging: false,
    allowTaint: true,
    ignoreElements: (el) => el.tagName === 'BUTTON' || el.classList?.contains('no-pdf')
  })

  // 3. Initialize jsPDF
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  // Margins for clean printable layout
  const marginX = options.marginX !== undefined ? options.marginX : (isLandscape ? 8 : 6)
  const marginTop = options.marginTop !== undefined ? options.marginTop : 8
  const marginBottom = options.marginBottom !== undefined ? options.marginBottom : 12

  const printableWidth = pageWidth - (marginX * 2)
  const printableHeight = pageHeight - (marginTop + marginBottom)

  // ── SPECIAL PATH: SINGLE-PAGE UNIFIED FIT FOR MIND MAPS ──────────────────────
  // A Mind Map is an interconnected concept tree: it must NEVER be sliced across pages!
  if (isMindMap) {
    // 1. Fill entire page edge-to-edge with seamless dark background (0 white borders!)
    pdf.setFillColor(10, 10, 15)
    pdf.rect(0, 0, pageWidth, pageHeight, 'F')

    const canvasRatio = canvas.width / canvas.height
    let imgW = printableWidth
    let imgH = imgW / canvasRatio

    // If height exceeds printable height, constrain by height instead
    if (imgH > printableHeight) {
      imgH = printableHeight
      imgW = imgH * canvasRatio
    }

    const posX = marginX + (printableWidth - imgW) / 2
    const posY = marginTop + (printableHeight - imgH) / 2

    const fullDataUrl = canvas.toDataURL('image/png')
    pdf.addImage(fullDataUrl, 'PNG', posX, posY, imgW, imgH, undefined, 'FAST')

    // Add watermark, top accent bar, and footer
    stampPageDecorations(pdf, 1, 1, pageWidth, pageHeight)

    const cleanFilename = (filename || 'jee-genius-mindmap.pdf').endsWith('.pdf') ? filename : `${filename}.pdf`
    pdf.save(cleanFilename)
    return true
  }

  // ── MULTI-PAGE PATH FOR FORMULA SHEETS, SHORT NOTES, ETC. ────────────────────
  const pxPerMm = canvas.width / printableWidth
  const pageHeightPx = Math.floor(printableHeight * pxPerMm)
  const totalCanvasHeight = canvas.height

  const ctx = canvas.getContext('2d')
  let currentY = 0
  const slices = []

  // Collect semantic DOM block boundaries to prevent slicing cards/equations in half
  const containerRect = element.getBoundingClientRect()
  const scaleFactor = canvas.width / (element.offsetWidth || containerRect.width || 1)
  const blocks = element.querySelectorAll('h1, h2, h3, h4, .badge, .formula-card, .mindmap-node, .card, p, table, tr, .katex-display, li, .divider')
  const forbiddenRanges = []
  blocks.forEach(b => {
    const rect = b.getBoundingClientRect()
    const top = Math.floor((rect.top - containerRect.top) * scaleFactor)
    const bottom = Math.ceil((rect.bottom - containerRect.top) * scaleFactor)
    if (bottom - top > 10 && top >= 0) {
      forbiddenRanges.push({ top, bottom })
    }
  })

  // 4. Calculate smart page breaks (avoid slicing across equations or cards)
  while (currentY < totalCanvasHeight) {
    const rawTargetY = currentY + pageHeightPx
    if (rawTargetY >= totalCanvasHeight) {
      slices.push({ startY: currentY, endY: totalCanvasHeight })
      break
    }

    let cleanCutY = rawTargetY
    const hitBlock = forbiddenRanges.find(r => r.top < rawTargetY && r.bottom > rawTargetY)
    if (hitBlock) {
      const candidateCut = hitBlock.top - 6 // Break right above the block
      if (candidateCut > currentY + (pageHeightPx * 0.35)) {
        cleanCutY = candidateCut
      } else {
        cleanCutY = findCleanPageBreakRow(ctx, canvas.width, rawTargetY, Math.floor(pageHeightPx * 0.25))
      }
    } else {
      cleanCutY = findCleanPageBreakRow(ctx, canvas.width, rawTargetY, Math.floor(pageHeightPx * 0.2))
    }

    // Safety fallback: ensure forward progress
    if (cleanCutY <= currentY + 120) {
      cleanCutY = rawTargetY
    }

    slices.push({ startY: currentY, endY: cleanCutY })
    currentY = cleanCutY
  }

  const totalPages = slices.length

  // 5. Render slices onto PDF pages
  for (let i = 0; i < totalPages; i++) {
    if (i > 0) pdf.addPage()

    // Fill entire page edge-to-edge with seamless dark background (0 white borders!)
    pdf.setFillColor(10, 10, 15)
    pdf.rect(0, 0, pageWidth, pageHeight, 'F')

    const { startY, endY } = slices[i]
    const sliceHeightPx = endY - startY
    const sliceHeightMm = sliceHeightPx / pxPerMm

    // Temporary canvas for this individual slice
    const sliceCanvas = document.createElement('canvas')
    sliceCanvas.width = canvas.width
    sliceCanvas.height = sliceHeightPx
    const sliceCtx = sliceCanvas.getContext('2d')

    // Dark background fill
    sliceCtx.fillStyle = '#0a0a0f'
    sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceHeightPx)

    // Draw the cropped portion of the main canvas
    sliceCtx.drawImage(
      canvas,
      0, startY, canvas.width, sliceHeightPx,
      0, 0, sliceCanvas.width, sliceHeightPx
    )

    const sliceDataUrl = sliceCanvas.toDataURL('image/png')
    pdf.addImage(sliceDataUrl, 'PNG', marginX, marginTop, printableWidth, sliceHeightMm, undefined, 'FAST')

    // Add watermark, top bar, and footer with page number
    stampPageDecorations(pdf, i + 1, totalPages, pageWidth, pageHeight)
  }

  const cleanFilename = (filename || 'jee-genius-notes.pdf').endsWith('.pdf') ? filename : `${filename}.pdf`
  pdf.save(cleanFilename)
  return true
}

/**
 * Export function that checks for existing rendered elements in DOM
 * and cleanly renders math without raw LaTeX syntax like \frac or \omega.
 */
export async function downloadTextAsPDF(content, title, subject = 'General', chapter = '') {
  // Check known export container IDs in order
  const candidates = [
    'shortnotes-export-card',
    'formula-export-card',
    'pyq-export-card',
    'studyplan-export-card',
    'mindmap-export-card',
    'notes-content',
    'formula-content'
  ]

  for (const id of candidates) {
    const el = document.getElementById(id)
    if (el) {
      const fn = `${(chapter || title || 'Notes').replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_')}_JEEGeniusAI.pdf`
      return downloadElementAsPDF(el, fn, { title, subject, chapter })
    }
  }

  // Fallback: If no rendered element is currently mounted in the active view,
  // format the text with clean mathematical symbols and generate PDF
  const brand = getActiveExamBrand()
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 14
  const maxWidth = pageWidth - margin * 2

  // Background
  pdf.setFillColor(10, 10, 15)
  pdf.rect(0, 0, pageWidth, pageHeight, 'F')

  // Top header bar
  pdf.setFillColor(20, 20, 35)
  pdf.rect(0, 0, pageWidth, 22, 'F')
  pdf.setFillColor(99, 102, 241)
  pdf.rect(0, 0, pageWidth, 2, 'F')

  pdf.setFontSize(13)
  pdf.setTextColor(241, 245, 249)
  pdf.setFont('helvetica', 'bold')
  pdf.text(brand, margin, 12)

  pdf.setFontSize(9)
  pdf.setTextColor(148, 163, 184)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`${subject} ${chapter ? '| ' + chapter : ''}`, margin, 18)
  pdf.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin, 18, { align: 'right' })

  // Document Title
  pdf.setFontSize(15)
  pdf.setTextColor(99, 102, 241)
  pdf.setFont('helvetica', 'bold')
  pdf.text(title, margin, 34)

  // Clean mathematical text (removes raw \frac, \omega, etc.)
  const cleanContent = latexToCleanMath(content)
    .replace(/\*\*/g, '')
    .replace(/#+/g, '')

  pdf.setFontSize(10)
  pdf.setTextColor(226, 232, 240)
  pdf.setFont('helvetica', 'normal')

  const lines = pdf.splitTextToSize(cleanContent, maxWidth)
  let y = 44

  for (const line of lines) {
    if (y > pageHeight - 20) {
      stampPageDecorations(pdf, pdf.getNumberOfPages(), pdf.getNumberOfPages(), pageWidth, pageHeight)
      pdf.addPage()
      pdf.setFillColor(10, 10, 15)
      pdf.rect(0, 0, pageWidth, pageHeight, 'F')
      y = 18
    }

    if (line.trim().startsWith('*') || line.trim().startsWith('-')) {
      pdf.setTextColor(190, 200, 225)
      pdf.text(line, margin + 2, y)
      y += 5.5
    } else {
      pdf.setTextColor(226, 232, 240)
      pdf.text(line, margin, y)
      y += 5.5
    }
  }

  const totalPages = pdf.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i)
    stampPageDecorations(pdf, i, totalPages, pageWidth, pageHeight)
  }

  const fn = `${(title || 'Notes').replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_')}_JEEGeniusAI.pdf`
  pdf.save(fn)
  return true
}
