const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ─── GET /api/ncert/books ──────────────────────────────────────────
// Returns a grouped list of all NCERT books
router.get('/books', auth, async (req, res) => {
  try {
    // Static catalog for NCERT books with dummy PDF URLs for demo
    const placeholderPdf = "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf";
    
    const grouped = {
      'Class 11': {
        Physics: [
          { title: "Class 11 Physics Part 1", chunks: 320, isPremium: false, pdfUrl: placeholderPdf },
          { title: "Class 11 Physics Part 2", chunks: 280, isPremium: false, pdfUrl: placeholderPdf }
        ],
        Chemistry: [
          { title: "Class 11 Chemistry Part 1", chunks: 290, isPremium: false, pdfUrl: placeholderPdf },
          { title: "Class 11 Chemistry Part 2", chunks: 275, isPremium: false, pdfUrl: placeholderPdf }
        ],
        Mathematics: [
          { title: "Class 11 Mathematics", chunks: 410, isPremium: false, pdfUrl: placeholderPdf }
        ]
      },
      'Class 12': {
        Physics: [
          { title: "Class 12 Physics Part 1", chunks: 310, isPremium: false, pdfUrl: placeholderPdf },
          { title: "Class 12 Physics Part 2", chunks: 295, isPremium: false, pdfUrl: placeholderPdf }
        ],
        Chemistry: [
          { title: "Class 12 Chemistry Part 1", chunks: 280, isPremium: false, pdfUrl: placeholderPdf },
          { title: "Class 12 Chemistry Part 2", chunks: 260, isPremium: false, pdfUrl: placeholderPdf }
        ],
        Mathematics: [
          { title: "Class 12 Mathematics Part 1", chunks: 320, isPremium: false, pdfUrl: placeholderPdf },
          { title: "Class 12 Mathematics Part 2", chunks: 330, isPremium: false, pdfUrl: placeholderPdf }
        ]
      }
    };

    res.json(grouped);
  } catch (err) {
    console.error('NCERT list error:', err);
    res.status(500).json({ error: 'Failed to fetch NCERT books' });
  }
});

module.exports = router;
