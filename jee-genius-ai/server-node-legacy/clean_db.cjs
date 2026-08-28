require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning all tables in the database...');
  
  // Delete child tables first to respect foreign keys
  await prisma.dailyUsage.deleteMany({});
  await prisma.mockTestScore.deleteMany({});
  await prisma.pYQAttempt.deleteMany({});
  await prisma.bookmark.deleteMany({});
  await prisma.studentNoteChunk.deleteMany({});
  await prisma.studentNote.deleteMany({});
  
  // Delete users
  await prisma.user.deleteMany({});
  
  // Delete other standalone tables
  await prisma.cachedContent.deleteMany({});
  await prisma.documentChunk.deleteMany({});
  await prisma.semanticCache.deleteMany({});
  
  console.log('Database is now completely empty.');
  await prisma.$disconnect();
}

main().catch(e => {
  console.error('Error cleaning database:', e);
  prisma.$disconnect();
  process.exit(1);
});
