const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// GET all notes for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const notes = await prisma.studentNote.findMany({
      where: { userId: req.user.userId },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(notes);
  } catch (err) {
    console.error('Error fetching notes:', err);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// POST a new note
router.post('/', auth, async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }
    const note = await prisma.studentNote.create({
      data: {
        userId: req.user.userId,
        title,
        content
      }
    });
    res.status(201).json(note);
  } catch (err) {
    console.error('Error creating note:', err);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// PUT (update) an existing note
router.put('/:id', auth, async (req, res) => {
  try {
    const { title, content } = req.body;
    const { id } = req.params;

    const note = await prisma.studentNote.updateMany({
      where: { id, userId: req.user.userId },
      data: { title, content }
    });

    if (note.count === 0) {
      return res.status(404).json({ error: 'Note not found or unauthorized' });
    }

    res.json({ message: 'Note updated successfully' });
  } catch (err) {
    console.error('Error updating note:', err);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// DELETE a note
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const note = await prisma.studentNote.deleteMany({
      where: { id, userId: req.user.userId }
    });

    if (note.count === 0) {
      return res.status(404).json({ error: 'Note not found or unauthorized' });
    }

    res.json({ message: 'Note deleted successfully' });
  } catch (err) {
    console.error('Error deleting note:', err);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// ─── Private RAG Routes ────────────────────────────────────────────────────
const multer = require('multer');
const pdfParse = require('pdf-parse');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const EMBED_MODEL = 'text-embedding-004';

function chunkText(text, size = 800) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  const chunks = [];
  let i = 0;
  while (i < cleaned.length) {
    let end = Math.min(i + size, cleaned.length);
    if (end < cleaned.length) {
      const boundary = cleaned.lastIndexOf('. ', end);
      if (boundary > i + 150) end = boundary + 1;
    }
    chunks.push(cleaned.slice(i, end).trim());
    i = end;
  }
  return chunks;
}

// POST /api/notes/upload — ingest a private note file into the student's personal vector store
router.post('/upload', auth, upload.single('document'), async (req, res) => {
  const userId = req.user.userId;
  const API_KEY = process.env.GEMINI_API_KEY;
  let title = req.body.title;
  let content = req.body.content;

  try {
    if (req.file) {
      if (req.file.mimetype === 'application/pdf') {
        const pdfData = await pdfParse(req.file.buffer);
        content = pdfData.text;
      } else {
        content = req.file.buffer.toString('utf-8');
      }
      if (!title) title = req.file.originalname.replace(/\.[^/.]+$/, '');
    }
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

    const chunks = chunkText(content);
    let savedCount = 0;

    for (const chunk of chunks) {
      if (chunk.length < 20) continue;
      const embedRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: `models/${EMBED_MODEL}`, content: { parts: [{ text: chunk }] } })
        }
      );
      if (!embedRes.ok) continue;
      const embedData = await embedRes.json();
      const vector = embedData?.embedding?.values;
      if (vector?.length > 0) {
        await prisma.$executeRaw`
          INSERT INTO "StudentNoteChunk" (id, "userId", title, content, embedding, "createdAt")
          VALUES (gen_random_uuid(), ${userId}, ${title}, ${chunk}, ${vector}::vector, NOW())
        `;
        savedCount++;
      }
    }

    res.json({ message: `"${title}" ingested — ${savedCount} chunks stored privately.`, chunks: savedCount });
  } catch (err) {
    console.error('Private note upload error:', err);
    res.status(500).json({ error: 'Failed to ingest private note' });
  }
});

// GET /api/notes/my-uploads — list all uploaded file titles for the student
router.get('/my-uploads', auth, async (req, res) => {
  try {
    const uploads = await prisma.$queryRaw`
      SELECT title, COUNT(*)::int AS chunks, MIN("createdAt") AS "uploadedAt"
      FROM "StudentNoteChunk"
      WHERE "userId" = ${req.user.userId}
      GROUP BY title
      ORDER BY "uploadedAt" DESC
    `;
    res.json(uploads);
  } catch (err) {
    console.error('My uploads error:', err);
    res.status(500).json({ error: 'Failed to fetch uploads' });
  }
});

// DELETE /api/notes/my-uploads/:title — delete a student's private uploaded note
router.delete('/my-uploads/:title', auth, async (req, res) => {
  try {
    const title = decodeURIComponent(req.params.title);
    const deleted = await prisma.studentNoteChunk.deleteMany({
      where: { title, userId: req.user.userId }
    });
    res.json({ message: `Deleted ${deleted.count} chunks for "${title}"` });
  } catch (err) {
    console.error('Delete private note error:', err);
    res.status(500).json({ error: 'Failed to delete' });
  }
});

module.exports = router;

