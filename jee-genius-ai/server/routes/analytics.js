const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  accelerateUrl: process.env.DATABASE_URL,
});

// Get performance analytics
router.get('/performance', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    // 1. Calculate Streak
    // Basic streak calculation based on DailyUsage records
    const usage = await prisma.dailyUsage.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 30 // Check last 30 days
    });

    let streak = 0;
    const today = new Date();
    // Normalize today's date to YYYY-MM-DD
    let currentDate = today.toISOString().split('T')[0];

    for (let i = 0; i < usage.length; i++) {
      if (usage[i].date === currentDate) {
        streak++;
        // Move back one day
        const prev = new Date(currentDate);
        prev.setDate(prev.getDate() - 1);
        currentDate = prev.toISOString().split('T')[0];
      } else if (i === 0) {
         // Check if they missed today, but maybe did yesterday
         const prev = new Date(currentDate);
         prev.setDate(prev.getDate() - 1);
         const yesterdayStr = prev.toISOString().split('T')[0];
         if (usage[i].date === yesterdayStr) {
             streak++;
             currentDate = yesterdayStr;
             // Move back another day for the next iteration
             const prev2 = new Date(currentDate);
             prev2.setDate(prev2.getDate() - 1);
             currentDate = prev2.toISOString().split('T')[0];
         } else {
            break;
         }
      } else {
        break;
      }
    }

    // 2. Mock Tests Done
    const mockTestsCount = await prisma.mockTestScore.count({
      where: { userId }
    });

    // 3. PYQs Solved & Accuracy
    const pyqAttempts = await prisma.pYQAttempt.findMany({
      where: { userId }
    });

    const pyqsSolved = pyqAttempts.length;
    let accuracy = 0;
    
    if (pyqsSolved > 0) {
      const correctCount = pyqAttempts.filter(p => p.isCorrect).length;
      accuracy = Math.round((correctCount / pyqsSolved) * 100);
    }

    // 4. Queries Used Today (For the dashboard)
    const todayStr = new Date().toISOString().split('T')[0];
    const todayUsage = await prisma.dailyUsage.findUnique({
      where: { userId_date: { userId, date: todayStr } }
    });

    res.json({
      streak,
      mockTestsCount,
      pyqsSolved,
      accuracy,
      queriesUsed: todayUsage?.count || 0
    });

  } catch (err) {
    console.error('Analytics Error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Save a PYQ attempt
router.post('/pyq-attempt', auth, async (req, res) => {
  try {
    const { subject, year, isCorrect } = req.body;
    const userId = req.user.userId;

    const attempt = await prisma.pYQAttempt.create({
      data: {
        userId,
        subject,
        year,
        isCorrect
      }
    });

    res.json({ success: true, attempt });
  } catch (err) {
    console.error('PYQ Attempt Error:', err);
    res.status(500).json({ error: 'Failed to save PYQ attempt' });
  }
});

// Get chapter-wise breakdown
router.get('/chapter-breakdown', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const mockScores = await prisma.mockTestScore.findMany({
      where: { userId },
      select: { subject: true, chapter: true, score: true, total: true }
    });

    const pyqAttempts = await prisma.pYQAttempt.findMany({
      where: { userId },
      select: { subject: true, chapter: true, isCorrect: true }
    });

    res.json({ mockScores, pyqAttempts });
  } catch (err) {
    console.error('Chapter Breakdown Error:', err);
    res.status(500).json({ error: 'Failed to fetch chapter breakdown' });
  }
});

// Get score trends
router.get('/trend', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    // A simplified trend calculation (aggregating mock scores by date)
    const mockScores = await prisma.mockTestScore.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    });

    // Group by date
    const dailyMap = {};
    mockScores.forEach(score => {
      const date = score.createdAt.toISOString().split('T')[0];
      if (!dailyMap[date]) dailyMap[date] = { date, totalScore: 0, totalMax: 0, count: 0 };
      dailyMap[date].totalScore += score.score;
      dailyMap[date].totalMax += score.total;
      dailyMap[date].count += 1;
    });

    const daily = Object.values(dailyMap).map(d => ({
      date: d.date,
      avgScore: Math.round((d.totalScore / d.totalMax) * 100),
      count: d.count
    }));

    res.json({ daily });
  } catch (err) {
    console.error('Trend Error:', err);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

module.exports = router;
