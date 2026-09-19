// PDF Export utility with JEE Genius AI watermark
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { WATERMARK_DATA_URI } from '../assets/watermarkBase64'

const WATERMARK_TEXT = 'JEE Genius AI'
const WATERMARK_URL = 'jeegenius.ai'

export async function downloadElementAsPDF(elementId, filename = 'jee-genius-notes.pdf') {
  const element = document.getElementById(elementId)
  if (!element) return

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#0a0a0f',
    useCORS: true,
  })

  const imgData = canvas.toDataURL('image/png')
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgWidth = pageWidth
  const imgHeight = (canvas.height * pageWidth) / canvas.width

  let heightLeft = imgHeight
  let position = 0

  // Add pages
  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
  heightLeft -= pageHeight

  while (heightLeft > 0) {
    position = heightLeft - imgHeight
    pdf.addPage()
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight
  }

  // Add watermark to every page
  const totalPages = pdf.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i)
    addWatermark(pdf, pageWidth, pageHeight)
  }

  pdf.save(filename)
}

function getActiveExamBrand() {
  const examId = typeof window !== 'undefined' ? localStorage.getItem('jg_selected_exam') : 'jee_main'
  const map = {
    jee_main: 'JEE GENIUS AI',
    jee_adv: 'JEE ADVANCED GENIUS'
  }
  return map[examId] || 'JEE GENIUS AI'
}

function addWatermark(pdf, pageWidth, pageHeight) {
  const brand = getActiveExamBrand()
  pdf.saveGraphicsState()

  try {
    // Graphic Watermark Image centered on page
    pdf.setGState(new pdf.GState({ opacity: 0.08 }))
    const wmWidth = 120
    const wmHeight = (602 / 673) * wmWidth
    const wmX = (pageWidth - wmWidth) / 2
    const wmY = (pageHeight - wmHeight) / 2
    pdf.addImage(WATERMARK_DATA_URI, 'PNG', wmX, wmY, wmWidth, wmHeight, undefined, 'FAST')
  } catch (err) {
    // Diagonal fallback watermark
    pdf.setGState(new pdf.GState({ opacity: 0.06 }))
    pdf.setFontSize(38)
    pdf.setTextColor(99, 102, 241)
    pdf.setFont('helvetica', 'bold')
    pdf.text(brand, pageWidth / 2, pageHeight / 2, {
      align: 'center',
      angle: 30,
    })
  }

  // Footer watermark
  pdf.setGState(new pdf.GState({ opacity: 0.35 }))
  pdf.setFontSize(8)
  pdf.setTextColor(150, 150, 180)
  pdf.text(
    `© ${new Date().getFullYear()} ${brand} | Powered by AI`,
    pageWidth / 2,
    pageHeight - 6,
    { align: 'center' }
  )

  // Top strip
  pdf.setGState(new pdf.GState({ opacity: 0.7 }))
  pdf.setFillColor(99, 102, 241)
  pdf.rect(0, 0, pageWidth, 1.5, 'F')

  pdf.restoreGraphicsState()
}

export function downloadTextAsPDF(content, title, subject, chapter) {
  const brand = getActiveExamBrand()
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 15
  const maxWidth = pageWidth - margin * 2

  // Header
  pdf.setFillColor(10, 10, 15)
  pdf.rect(0, 0, pageWidth, pageHeight, 'F')

  // Top bar
  pdf.setFillColor(99, 102, 241)
  pdf.rect(0, 0, pageWidth, 2, 'F')

  // Logo area
  pdf.setFillColor(20, 20, 35)
  pdf.rect(0, 0, pageWidth, 22, 'F')
  try {
    pdf.addImage(WATERMARK_DATA_URI, 'PNG', margin, 3.5, 16, 14.3, undefined, 'FAST')
    pdf.setFontSize(13)
    pdf.setTextColor(241, 245, 249)
    pdf.setFont('helvetica', 'bold')
    pdf.text(brand, margin + 19, 13)
  } catch (e) {
    pdf.setFontSize(13)
    pdf.setTextColor(241, 245, 249)
    pdf.setFont('helvetica', 'bold')
    pdf.text(brand, margin, 12)
  }
  pdf.setFontSize(9)
  pdf.setTextColor(148, 163, 184)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`${subject} | ${chapter}`, margin, 18)
  pdf.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin, 18, { align: 'right' })

  // Title
  pdf.setFontSize(16)
  pdf.setTextColor(99, 102, 241)
  pdf.setFont('helvetica', 'bold')
  pdf.text(title, margin, 35)

  // Content
  pdf.setFontSize(10)
  pdf.setTextColor(226, 232, 240)
  pdf.setFont('helvetica', 'normal')

  const lines = pdf.splitTextToSize(content.replace(/\*\*/g, '').replace(/#+/g, ''), maxWidth)
  let y = 45

  for (const line of lines) {
    if (y > pageHeight - 20) {
      addWatermark(pdf, pageWidth, pageHeight)
      pdf.addPage()
      pdf.setFillColor(10, 10, 15)
      pdf.rect(0, 0, pageWidth, pageHeight, 'F')
      y = 20
    }
    // Style headers
    if (line.startsWith('## ') || line.startsWith('### ')) {
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(139, 92, 246)
      pdf.setFontSize(11)
      pdf.text(line.replace(/^#+\s/, ''), margin, y)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(226, 232, 240)
      pdf.setFontSize(10)
      y += 7
    } else {
      pdf.text(line, margin, y)
      y += 5.5
    }
  }

  addWatermark(pdf, pageWidth, pageHeight)
  pdf.save(`${title.replace(/\s+/g, '_')}_JEEGeniusAI.pdf`)
}
