require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = 'gemini-embedding-2';

// Helper to wait
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Map filename to Human Readable Title
function mapFilenameToTitle(filename) {
  let title = filename.replace('.pdf', '');
  // Matches e.g. kech101, lemh2ps
  const match = title.match(/^([kl])(e|h)(ch|mh|ph)(\d)([\da-z]{2})$/i);
  if (match) {
    const cls = match[1].toLowerCase() === 'k' ? 'Class 11' : 'Class 12';
    const subCode = match[3].toLowerCase();
    const subject = subCode === 'ch' ? 'Chemistry' : subCode === 'mh' ? 'Mathematics' : 'Physics';
    const part = match[4];
    const ch = match[5];
    
    let chapterName = ch;
    if (ch.match(/^\d+$/)) {
      chapterName = `Chapter ${parseInt(ch, 10)}`;
    } else {
      chapterName = `Appendix/Answers (${ch.toUpperCase()})`;
    }
    return `NCERT ${cls} ${subject} Part ${part} - ${chapterName}`;
  }
  return title;
}

// Chunking logic exactly like server/routes/knowledge.js
function chunkText(text, size = 1000) {
  const chunks = [];
  const cleaned = text.replace(/\s+/g, ' ').trim();
  let index = 0;
  while (index < cleaned.length) {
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

// Embed via Gemini API — with exponential backoff retries on 429
async function getEmbedding(text, retries = 6) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:embedContent?key=${API_KEY}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: `models/${MODEL}`,
        content: { parts: [{ text }] },
        outputDimensionality: 768
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return data?.embedding?.values || null;
    }

    if (res.status === 429) {
      // Rate limited — wait with exponential backoff before retrying
      const waitMs = Math.min(2000 * Math.pow(2, attempt), 64000); // 2s, 4s, 8s ... up to 64s
      console.warn(`   [RATE LIMIT] 429 — waiting ${waitMs / 1000}s before retry ${attempt + 1}/${retries}...`);
      await sleep(waitMs);
    } else {
      console.error(`   [EMBED ERROR] ${res.status} ${res.statusText}`);
      return null;
    }
  }
  console.error(`   [EMBED FAIL] Exhausted retries for chunk.`);
  return null;
}
// Traverse directories and find PDFs
function findPDFs(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      findPDFs(fullPath, fileList);
    } else if (fullPath.endsWith('.pdf')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

async function main() {
  const extractDir = path.join(__dirname, '../jee database');
  if (!fs.existsSync(extractDir)) {
    console.error(`Database directory not found: ${extractDir}`);
    process.exit(1);
  }

  const pdfs = findPDFs(extractDir);
  console.log(`Found ${pdfs.length} PDFs to process.`);

  for (const pdfPath of pdfs) {
    const filename = path.basename(pdfPath);
    const title = mapFilenameToTitle(filename);
    
    // Check if we already ingested this document (with DB reconnect)
    let existing;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        existing = await prisma.$queryRaw`
          SELECT COUNT(*)::int AS count FROM "DocumentChunk" WHERE title = ${title}
        `;
        break;
      } catch (e) {
        if (attempt < 4) {
          console.warn(`   [DB] Connection error checking skip, reconnecting in 10s... (${e.code || e.message})`);
          await prisma.$disconnect();
          await sleep(10000);
          await prisma.$connect();
        } else {
          console.error(`   [DB FATAL] Could not reach DB for ${filename}. Skipping.`);
        }
      }
    }

    if (existing && existing[0] && existing[0].count > 0) {
      console.log(`[SKIP] Already ingested: ${title} (${existing[0].count} chunks)`);
      continue;
    }

    console.log(`\n[PROCESS] Reading ${filename} -> "${title}"...`);
    try {
      const dataBuffer = fs.readFileSync(pdfPath);
      const pdfData = await pdfParse(dataBuffer);
      const content = pdfData.text;

      const chunks = chunkText(content);
      console.log(`   -> Extracted ${chunks.length} chunks. Getting embeddings...`);

      let savedCount = 0;
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        if (chunk.trim().length < 20) continue;

        const vector = await getEmbedding(chunk);
        if (vector && vector.length > 0) {
          // Retry DB insert on connection failure
          for (let dbAttempt = 0; dbAttempt < 5; dbAttempt++) {
            try {
              await prisma.$executeRaw`
                INSERT INTO "DocumentChunk" ("id", "title", "content", "embedding", "createdAt")
                VALUES (gen_random_uuid(), ${title}, ${chunk}, ${vector}::vector, NOW())
              `;
              savedCount++;
              break;
            } catch (dbErr) {
              if (dbAttempt < 4) {
                console.warn(`   [DB] Insert failed, reconnecting in 15s... (${dbErr.code || dbErr.message})`);
                await prisma.$disconnect();
                await sleep(15000);
                await prisma.$connect();
              } else {
                console.error(`   [DB] Failed to save chunk after 5 attempts, skipping chunk.`);
              }
            }
          }
        }
        
        // 2s base delay = ~30 RPM, well within gemini-embedding-2 free tier limits
        await sleep(2000);
      }
      console.log(`   [DONE] Ingested ${savedCount} chunks for "${title}".`);
    } catch (err) {
      console.error(`   [ERROR] Failed processing ${filename}:`, err.message);
    }
  }

  console.log("\n✅ All PDFs processed.");
  await prisma.$disconnect();
  process.exit(0);
}

main().catch(console.error);
