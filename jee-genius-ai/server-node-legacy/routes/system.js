const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const prisma = new PrismaClient();

// ==========================================
// FEEDBACK ROUTES
// ==========================================

// Submit Feedback (User)
router.post('/feedback', authenticateToken, async (req, res) => {
  const { type, message } = req.body;
  if (!type || !message) {
    return res.status(400).json({ error: 'Type and message are required' });
  }

  try {
    const feedback = await prisma.feedback.create({
      data: {
        userId: req.user.userId,
        type,
        message,
        status: 'new'
      }
    });
    res.json(feedback);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Feedback (Admin)
router.get('/feedback', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const feedback = await prisma.feedback.findMany({
      include: {
        user: { select: { name: true, email: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(feedback);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Resolve Feedback (Admin)
router.delete('/feedback/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await prisma.feedback.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==========================================
// NOTIFICATION ROUTES
// ==========================================

// Get Notifications (User)
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Broadcast Notification (Admin)
router.post('/notifications', authenticateToken, requireAdmin, async (req, res) => {
  const { title, message, type } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required' });
  }

  try {
    const notification = await prisma.notification.create({
      data: {
        title,
        message,
        type: type || 'update'
      }
    });
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
