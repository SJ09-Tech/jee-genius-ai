// Run from inside server/ directory to use its node_modules
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function main() {
  const total = await p.$queryRaw`SELECT COUNT(*)::int AS total FROM "DocumentChunk"`;
  console.log('\n=== DATABASE INGESTION STATUS ===');
  console.log('Total chunks in DB:', total[0].total);

  const rows = await p.$queryRaw`SELECT title, COUNT(*)::int AS cnt FROM "DocumentChunk" GROUP BY title ORDER BY title`;
  console.log('\nIngested chapters (' + rows.length + '):');
  rows.forEach(r => console.log('  [' + r.cnt + ']', r.title));
  await p.$disconnect();
}

main().catch(e => { console.error(e.message); p.$disconnect(); });
