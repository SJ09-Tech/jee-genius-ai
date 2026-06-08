const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  accelerateUrl: process.env.DATABASE_URL,
});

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

module.exports = router;
