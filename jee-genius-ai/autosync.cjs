const { execSync } = require('child_process');

console.log("🚀 GitHub Auto-Sync script loaded!");
console.log("This will check for changes and sync to GitHub every 5 minutes.");

function checkGitInstalled() {
  try {
    execSync('git --version', { stdio: 'ignore' });
    return true;
  } catch (e) {
    return false;
  }
}

setInterval(() => {
  if (!checkGitInstalled()) {
    console.log("⚠️ [Auto-Sync] Git is not installed or not in PATH. Please install Git for Windows to enable auto-sync.");
    return;
  }

  try {
    // Check if it's a git repository
    try {
      execSync('git status --porcelain', { stdio: 'ignore' });
    } catch (e) {
      console.log("⚠️ [Auto-Sync] This folder is not a git repository yet. Run 'git init' first.");
      return;
    }

    // Check if there are any changes
    const status = execSync('git status --porcelain').toString();
    
    if (status.trim() !== '') {
      console.log(`\n[${new Date().toLocaleTimeString()}] Changes detected! Syncing to GitHub...`);
      execSync('git add .');
      execSync(`git commit -m "Auto-sync update: ${new Date().toLocaleString()}"`);
      
      // Try to push (will only succeed if remote is configured)
      try {
        execSync('git push origin main');
        console.log("✅ Successfully synced to GitHub!");
      } catch (pushErr) {
        console.log("⚠️ [Auto-Sync] Committed locally, but could not push to remote. Have you set up your GitHub remote?");
      }
    }
  } catch (error) {
    console.error("❌ Failed to sync:", error.message);
  }
}, 5 * 60 * 1000); // Runs every 5 minutes (300,000 milliseconds)
