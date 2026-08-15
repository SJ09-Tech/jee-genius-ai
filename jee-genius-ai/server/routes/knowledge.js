const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Configure multer for memory storage
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

const MODEL = 'gemini-embedding-2';
const API_KEY = process.env.GEMINI_API_KEY;

// Chunking helper: splits text into ~1000 character sentence-aware chunks
function chunkText(text, size = 1000) {
  const chunks = [];
  // Clean up excessive whitespace
  const cleaned = text.replace(/\s+/g, ' ').trim();
  let index = 0;
  while (index < cleaned.length) {
    // Try to split at a sentence boundary
    let end = Math.min(index + size, cleaned.length);
    if (end < cleaned.length) {
      const boundary = cleaned.lastIndexOf('. ', end);
      if (boundary > index + 200) end = boundary + 1;
    }
    chunks.push(cleaned.slice(index, end).trim());
    index = end;
  }
  return chunks;
}

// Embed a single text string using Gemini
async function getEmbedding(text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:embedContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${MODEL}`,
      content: { parts: [{ text }] },
      outputDimensionality: 768
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.embedding?.values || null;
}

// ─── POST /api/knowledge/ingest ────────────────────────────────────────────
// Admin upload route — accepts PDF or TXT files, or raw text body
router.post('/ingest', auth, upload.single('document'), async (req, res) => {
  try {
    let title = req.body.title;
    let content = req.body.content;
    const isPremium = req.body.isPremium === 'true' || req.body.isPremium === true;

    // Handle file upload
    if (req.file) {
      if (req.file.mimetype === 'application/pdf') {
        const pdfData = await pdfParse(req.file.buffer);
        content = pdfData.text;
      } else if (req.file.mimetype === 'text/plain') {
        content = req.file.buffer.toString('utf-8');
      }
      if (!title) title = req.file.originalname.replace(/\.[^/.]+$/, '');
    }

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content (or file) are required' });
    }

    const chunks = chunkText(content);
    let savedCount = 0;

    for (const chunk of chunks) {
      if (chunk.trim().length < 20) continue; // Skip near-empty chunks

      const vector = await getEmbedding(chunk);
      if (vector && vector.length > 0) {
        await prisma.$executeRaw`
          INSERT INTO "DocumentChunk" ("id", "title", "content", "isPremium", "embedding", "createdAt")
          VALUES (gen_random_uuid(), ${title}, ${chunk}, ${isPremium}, ${vector}::vector, NOW())
        `;
        savedCount++;
      }
    }

    res.json({
      message: `Successfully ingested "${title}" — ${savedCount} chunks embedded.`,
      totalChunks: savedCount,
    });
  } catch (err) {
    console.error('Ingest Error:', err);
    res.status(500).json({ error: 'Failed to ingest document' });
  }
});

// ─── GET /api/knowledge/documents ──────────────────────────────────────────
// Returns a grouped list of all document titles + chunk counts
router.get('/documents', auth, async (req, res) => {
  try {
    const docs = await prisma.$queryRaw`
      SELECT
        title,
        COUNT(*)::int AS chunks,
        MIN("createdAt") AS "uploadedAt"
      FROM "DocumentChunk"
      GROUP BY title
      ORDER BY "uploadedAt" DESC
    `;
    res.json(docs);
  } catch (err) {
    console.error('Documents list error:', err);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// ─── DELETE /api/knowledge/documents/:title ─────────────────────────────
// Deletes all chunks belonging to a document title
router.delete('/documents/:title', auth, async (req, res) => {
  try {
    const title = decodeURIComponent(req.params.title);
    const deleted = await prisma.documentChunk.deleteMany({ where: { title } });
    res.json({ message: `Deleted ${deleted.count} chunks for "${title}"` });
  } catch (err) {
    console.error('Delete document error:', err);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// ─── DELETE /api/knowledge/cache ───────────────────────────────────────────
// Clears all semantic cache entries
router.delete('/cache', auth, async (req, res) => {
  try {
    const deleted = await prisma.semanticCache.deleteMany({});
    res.json({ message: `Cleared ${deleted.count} cache entries` });
  } catch (err) {
    console.error('Clear cache error:', err);
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

module.exports = router;
