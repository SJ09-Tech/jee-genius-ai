const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const crypto = require('crypto');

const MODEL = 'gemini-1.5-flash';
// We use the real variable name from the environment, but it's hidden on the server
const API_KEY = process.env.GEMINI_API_KEY; 

// Plan Limits definition (same as frontend)
const PLANS = {
  free: { queriesPerDay: 10 },
  pro: { queriesPerDay: 999999 },
  annual: { queriesPerDay: 999999 },
};

router.post('/generate', auth, async (req, res) => {
  try {
    const { prompt } = req.body;
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0];

    // 1. Get user and their plan
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // 2. Check Daily Limits
    const limit = PLANS[user.plan]?.queriesPerDay || 5;
    
    let usage = await prisma.dailyUsage.findUnique({
      where: { userId_date: { userId, date: today } }
    });

    if (usage && usage.count >= limit) {
      return res.status(429).json({ error: 'Daily limit reached. Please upgrade to Pro.' });
    }

    // --- 3. CHECK CACHE FIRST ---
    const promptHash = crypto.createHash('sha256').update(prompt).digest('hex');
    const cached = await prisma.cachedContent.findUnique({ where: { promptHash } });

    if (cached) {
      // Increment usage in DB even if cached
      await prisma.dailyUsage.upsert({
        where: { userId_date: { userId, date: today } },
        update: { count: { increment: 1 } },
        create: { userId, date: today, count: 1 }
      });
      return res.json({ text: cached.response });
    }

    // --- 3.5. RAG: KNOWLEDGE BASE SEARCH & SEMANTIC CACHE ---
    let augmentedPrompt = prompt;
    let promptVector = null;
    try {
      // Embed the user's prompt
      const embedUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${API_KEY}`;
      const embedRes = await fetch(embedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'models/gemini-embedding-2',
          content: { parts: [{ text: prompt }] },
          outputDimensionality: 768
        }),
      });

      if (embedRes.ok) {
        const embedData = await embedRes.json();
        const vector = embedData?.embedding?.values;

        if (vector && vector.length > 0) {
          promptVector = vector;
          // Query SemanticCache for closest match
          const similarCache = await prisma.$queryRaw`
            SELECT response, (1 - (embedding <=> ${vector}::vector)) AS similarity
            FROM "SemanticCache"
            ORDER BY embedding <=> ${vector}::vector
            LIMIT 1;
          `;

          if (similarCache && similarCache.length > 0 && similarCache[0].similarity > 0.95) {
            // High similarity match found! Return cached response
            await prisma.dailyUsage.upsert({
              where: { userId_date: { userId, date: today } },
              update: { count: { increment: 1 } },
              create: { userId, date: today, count: 1 }
            });
            return res.json({ text: similarCache[0].response });
          }

          // Query pgvector — top 3 shared NCERT chunks (respect isPremium for free users)
          let similarDocs;
          if (user.plan === 'free') {
            similarDocs = await prisma.$queryRaw`
              SELECT content, title
              FROM "DocumentChunk"
              WHERE "isPremium" = false
              ORDER BY embedding <=> ${vector}::vector
              LIMIT 3;
            `;
          } else {
            similarDocs = await prisma.$queryRaw`
              SELECT content, title
              FROM "DocumentChunk"
              ORDER BY embedding <=> ${vector}::vector
              LIMIT 3;
            `;
          }

          // Query pgvector — top 2 private student note chunks (only for premium users)
          let studentDocs = [];
          if (user.plan !== 'free') {
            studentDocs = await prisma.$queryRaw`
              SELECT content, title
              FROM "StudentNoteChunk"
              WHERE "userId" = ${userId}
              ORDER BY embedding <=> ${vector}::vector
              LIMIT 2;
            `;
          }

          let contextParts = [];
          if (studentDocs && studentDocs.length > 0) {
            contextParts.push(`=== Student's Personal Notes ===\n${studentDocs.map(d => `[${d.title}]: ${d.content}`).join('\n\n')}`);
          }
          if (similarDocs && similarDocs.length > 0) {
            contextParts.push(`=== NCERT Knowledge Base ===\n${similarDocs.map(d => `[${d.title}]: ${d.content}`).join('\n\n')}`);
          }

          if (contextParts.length > 0) {
            augmentedPrompt = `${contextParts.join('\n\n')}\n\nUsing the context above (especially the student's own notes if relevant), answer the following question accurately.\n\nStudent Question: ${prompt}`;
          }
        }
      }
    } catch (ragErr) {
      console.error('RAG Search Error:', ragErr);
      // Fail gracefully and use normal prompt
    }
    
    // --- 3.7. TIERED LOGIC: RESTRICT FREE USERS ---
    const { type } = req.body;
    if (user.plan === 'free') {
      if (type === 'tutor') {
        augmentedPrompt += "\n\nIMPORTANT SYSTEM RULE: The student is on a FREE plan. You must ONLY provide the final answer in one word or one short sentence. DO NOT provide step-by-step solutions, explanations, or any other details.";
      } else if (type === 'mock') {
        augmentedPrompt += "\n\nIMPORTANT SYSTEM RULE: The student is on a FREE plan. For the 'solution' field in your JSON, you MUST output exactly: 'Upgrade to Premium for step-by-step solutions.' DO NOT provide the actual solution.";
      }
    }

    // 4. Make secure call to AI service
    if (!API_KEY) {
      return res.status(500).json({ error: 'Server AI Key is missing' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    const aiResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: augmentedPrompt }] }],
        generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 2048 },
      }),
    });

    if (!aiResponse.ok) {
      const errData = await aiResponse.json();
      throw new Error(errData?.error?.message || 'AI service error');
    }

    const aiData = await aiResponse.json();
    const textResult = aiData?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response.';

    // --- 4. SAVE TO CACHE ---
    if (textResult !== 'No response.') {
      await prisma.cachedContent.create({
        data: { promptHash, prompt, response: textResult }
      }).catch(e => console.error('Cache save error:', e)); // catch error if concurrent requests try to save same hash
      
      // Save to Semantic Cache
      if (promptVector) {
        await prisma.$executeRaw`
          INSERT INTO "SemanticCache" (id, prompt, response, embedding, "createdAt")
          VALUES (gen_random_uuid(), ${prompt}, ${textResult}, ${promptVector}::vector, NOW());
        `.catch(e => console.error('Semantic cache save error:', e));
      }
    }

    // 4. Increment usage in DB
    await prisma.dailyUsage.upsert({
      where: { userId_date: { userId, date: today } },
      update: { count: { increment: 1 } },
      create: { userId, date: today, count: 1 }
    });

    res.json({ text: textResult });

  } catch (err) {
    console.error('AI Error:', err);
    res.status(500).json({ error: err.message || 'AI processing failed' });
  }
});

router.get('/daily-challenge', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const promptHash = crypto.createHash('sha256').update(`Daily Challenge ${today}`).digest('hex');
    
    // Check if we already generated today's challenge
    const cached = await prisma.cachedContent.findUnique({ where: { promptHash } });
    if (cached) {
      return res.json({ challenge: JSON.parse(cached.response) });
    }

    if (!API_KEY) return res.status(500).json({ error: 'Server AI Key is missing' });

    const prompt = `Generate a single, interesting JEE-level daily challenge question.
Return ONLY valid JSON:
{
  "question": "The question text",
  "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
  "answer": "A",
  "solution": "Detailed explanation",
  "subject": "Physics"
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    const aiResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 }
      }),
    });

    const aiData = await aiResponse.json();
    let textResult = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textResult) throw new Error('No response from AI');

    const match = textResult.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Could not parse daily challenge JSON');
    
    const challengeJSON = match[0];

    await prisma.cachedContent.create({
      data: { promptHash, prompt: `Daily Challenge ${today}`, response: challengeJSON }
    }).catch(e => console.error('Cache save error:', e));

    res.json({ challenge: JSON.parse(challengeJSON) });
  } catch (err) {
    console.error('Daily Challenge Error:', err);
    res.status(500).json({ error: 'Failed to generate daily challenge' });
  }
});

module.exports = router;
