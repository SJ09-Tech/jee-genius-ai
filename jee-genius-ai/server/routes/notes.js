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

// ─── User File Uploads ────────────────────────────────────────────────────
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../jee database/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage, limits: { fileSize: 20 * 1024 * 1024 } });

// POST /api/notes/upload — upload a file
router.post('/upload', auth, upload.single('document'), async (req, res) => {
  const userId = req.user.userId;
  let title = req.body.title;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    if (!title) title = req.file.originalname;

    const fileUrl = `/uploads/${req.file.filename}`;

    const userFile = await prisma.userFile.create({
      data: {
        userId,
        title,
        fileUrl
      }
    });

    res.json({ message: `"${title}" uploaded successfully.`, file: userFile });
  } catch (err) {
    console.error('File upload error:', err);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// GET /api/notes/my-uploads — list all uploaded files for the student
router.get('/my-uploads', auth, async (req, res) => {
  try {
    const uploads = await prisma.userFile.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(uploads);
  } catch (err) {
    console.error('My uploads error:', err);
    res.status(500).json({ error: 'Failed to fetch uploads' });
  }
});

// DELETE /api/notes/my-uploads/:id — delete a student's uploaded file
router.delete('/my-uploads/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get the file to delete from disk
    const userFile = await prisma.userFile.findUnique({
      where: { id, userId: req.user.userId }
    });
    
    if (!userFile) {
      return res.status(404).json({ error: 'File not found or unauthorized' });
    }
    
    // Delete file from disk
    const filePath = path.join(__dirname, '../../jee database', userFile.fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    const deleted = await prisma.userFile.delete({
      where: { id }
    });
    
    res.json({ message: `Deleted file "${deleted.title}"` });
  } catch (err) {
    console.error('Delete file error:', err);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

module.exports = router;

