const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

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

// Save a mock test score
router.post('/save-score', auth, async (req, res) => {
  try {
    const { subject, chapter, score, total } = req.body;
    const userId = req.user.userId;

    const record = await prisma.mockTestScore.create({
      data: { userId, subject, chapter, score, total }
    });

    res.json({ success: true, record });
  } catch (err) {
    console.error('Save Score Error:', err);
    res.status(500).json({ error: 'Failed to save score' });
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

    // Aggregate Subject Breakdown from PYQAttempts
    const pyqAttempts = await prisma.pYQAttempt.findMany({ where: { userId } });
    const subjectMap = {};
    const subjectsList = ['Physics', 'Chemistry', 'Mathematics'];
    subjectsList.forEach(s => subjectMap[s] = { subject: s, correct: 0, total: 0 });

    pyqAttempts.forEach(p => {
      if (subjectMap[p.subject]) {
        subjectMap[p.subject].total += 1;
        if (p.isCorrect) subjectMap[p.subject].correct += 1;
      }
    });

    const subjectBreakdown = subjectsList.map(s => {
      const total = subjectMap[s].total;
      const correct = subjectMap[s].correct;
      return {
        subject: s,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
        solved: total
      };
    });

    // Dummy question types for now (since we don't track type in DB yet)
    const questionTypes = [
      { name: 'Single Choice', value: 55 },
      { name: 'Multiple Choice', value: 15 },
      { name: 'Integer Type', value: 20 },
      { name: 'Match the Following', value: 10 }
    ];

    res.json({ daily, subjectBreakdown, questionTypes });
  } catch (err) {
    console.error('Trend Error:', err);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

// Get global admin stats
router.get('/admin/stats', auth, async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    
    const queryUsage = await prisma.dailyUsage.aggregate({
      _sum: { count: true }
    });
    const totalQueries = queryUsage._sum.count || 0;

    const cacheHits = await prisma.semanticCache.count();
    const documentChunks = await prisma.documentChunk.count();

    res.json({
      totalUsers,
      totalQueries,
      cacheHits,
      documentChunks,
      savings: cacheHits * 0.05 // Assuming $0.05 saved per cached query
    });
  } catch (err) {
    console.error('Admin Stats Error:', err);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

module.exports = router;
