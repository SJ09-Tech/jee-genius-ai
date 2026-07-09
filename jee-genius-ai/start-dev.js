import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 Starting JEE Genius AI (Vite + Git AutoSync)...');

// 1. Start the Vite Dev Server
const viteProcess = spawn('npx', ['vite'], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname
});

// 2. Start the Auto-Sync script
const syncProcess = spawn('node', ['autosync.cjs'], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname
});

// Handle termination cleanly
const cleanup = () => {
  console.log('\n🛑 Shutting down dev server and auto-sync...');
  viteProcess.kill();
  syncProcess.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
