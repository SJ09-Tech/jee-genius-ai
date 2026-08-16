const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ─── GET /api/ncert/books ──────────────────────────────────────────
// Returns a grouped list of all NCERT books
router.get('/books', auth, async (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../jee database');
    const classes = ['11th ncert', '12th ncert'];
    
    const grouped = {
      'Class 11': {},
      'Class 12': {}
    };

    classes.forEach((cls) => {
      const classKey = cls === '11th ncert' ? 'Class 11' : 'Class 12';
      const extractedPath = path.join(dbPath, cls, 'extracted');
      
      if (fs.existsSync(extractedPath)) {
        const subjects = fs.readdirSync(extractedPath);
        subjects.forEach(subject => {
          const niceSubject = subject.toUpperCase();
          if (!grouped[classKey][niceSubject]) {
            grouped[classKey][niceSubject] = [];
          }
          
          const subjectPath = path.join(extractedPath, subject);
          if (fs.statSync(subjectPath).isDirectory()) {
            const files = fs.readdirSync(subjectPath).filter(f => f.endsWith('.pdf'));
            files.forEach(file => {
              grouped[classKey][niceSubject].push({
                title: file.replace('.pdf', ''),
                chunks: 'PDF',
                isPremium: false,
                pdfUrl: `${process.env.VITE_API_URL || 'http://localhost:5001'}/ncert-pdfs/${encodeURIComponent(cls)}/extracted/${encodeURIComponent(subject)}/${encodeURIComponent(file)}`
              });
            });
          }
        });
      }
    });

    res.json(grouped);
  } catch (err) {
    console.error('NCERT list error:', err);
    res.status(500).json({ error: 'Failed to fetch NCERT books' });
  }
});

module.exports = router;
