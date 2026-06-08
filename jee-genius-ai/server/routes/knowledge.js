const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  accelerateUrl: process.env.DATABASE_URL,
});

// Configure multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

const MODEL = 'text-embedding-004';
const API_KEY = process.env.GEMINI_API_KEY;

// Chunking helper: splits text into roughly ~1000 character chunks
function chunkText(text, size = 1000) {
  const chunks = [];
  let index = 0;
  while (index < text.length) {
    chunks.push(text.slice(index, index + size));
    index += size;
  }
  return chunks;
}

// Admin Upload Route (accepts text or PDF files)
router.post('/ingest', auth, upload.single('document'), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    let title = req.body.title;
    let content = req.body.content;

    // Handle PDF upload
    if (req.file) {
      if (req.file.mimetype === 'application/pdf') {
        const pdfData = await pdfParse(req.file.buffer);
        content = pdfData.text;
      } else if (req.file.mimetype === 'text/plain') {
        content = req.file.buffer.toString('utf-8');
      }
      if (!title) title = req.file.originalname;
    }

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content (or file) are required' });
    }

    const chunks = chunkText(content);
    let savedCount = 0;

    for (const chunk of chunks) {
      if (chunk.trim().length < 10) continue; // Skip empty chunks

      // 1. Get embedding from Gemini
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:embedContent?key=${API_KEY}`;
      const embedRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: `models/${MODEL}`,
          content: { parts: [{ text: chunk }] },
        }),
      });

      if (!embedRes.ok) continue;

      const embedData = await embedRes.json();
      const vector = embedData?.embedding?.values;

      if (vector && vector.length > 0) {
        // 2. Save to pgvector using raw SQL
        await prisma.$executeRaw`
          INSERT INTO "DocumentChunk" ("id", "title", "content", "embedding", "createdAt")
          VALUES (
            gen_random_uuid(), 
            ${title}, 
            ${chunk}, 
            ${vector}::vector, 
            NOW()
          )
        `;
        savedCount++;
      }
    }

    res.json({ message: `Successfully ingested ${savedCount} chunks from ${title}.`, totalChunks: chunks.length });
  } catch (err) {
    console.error('Ingest Error:', err);
    res.status(500).json({ error: 'Failed to ingest document' });
  }
});

module.exports = router;
