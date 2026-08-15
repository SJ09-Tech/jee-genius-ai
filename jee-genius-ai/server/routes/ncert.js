const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ─── GET /api/ncert/books ──────────────────────────────────────────
// Returns a grouped list of all NCERT books
router.get('/books', auth, async (req, res) => {
  try {
    const docs = await prisma.$queryRaw`
      SELECT
        title,
        COUNT(*)::int AS chunks,
        MIN("createdAt") AS "uploadedAt",
        BOOL_OR("isPremium") as "isPremium"
      FROM "DocumentChunk"
      GROUP BY title
      ORDER BY "title" ASC
    `;

    // Grouping by class and subject
    const grouped = {
      'Class 11': { Physics: [], Chemistry: [], Mathematics: [] },
      'Class 12': { Physics: [], Chemistry: [], Mathematics: [] }
    };

    docs.forEach(doc => {
      let matched = false;
      const t = doc.title;
      const classLevel = t.includes('Class 11') ? 'Class 11' : (t.includes('Class 12') ? 'Class 12' : null);
      if (classLevel) {
        if (t.includes('Physics')) { grouped[classLevel].Physics.push(doc); matched = true; }
        else if (t.includes('Chemistry')) { grouped[classLevel].Chemistry.push(doc); matched = true; }
        else if (t.includes('Mathematics')) { grouped[classLevel].Mathematics.push(doc); matched = true; }
      }
      
      if (!matched) {
        if (!grouped.Other) grouped.Other = [];
        grouped.Other.push(doc);
      }
    });

    res.json(grouped);
  } catch (err) {
    console.error('NCERT list error:', err);
    res.status(500).json({ error: 'Failed to fetch NCERT books' });
  }
});

module.exports = router;
