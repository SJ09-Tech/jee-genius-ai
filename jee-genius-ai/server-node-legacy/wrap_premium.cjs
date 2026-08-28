const fs = require('fs');
const path = require('path');

const files = [
  { name: 'Analytics.jsx', desc: 'Advanced Analytics', txt: 'Unlock deep insights, performance tracking, and weak topic identification to skyrocket your JEE score.' },
  { name: 'StudyPlanner.jsx', desc: 'AI Study Planner', txt: 'Get a personalized daily schedule that adapts to your weak areas and maximizes your retention.' },
  { name: 'FormulaSheet.jsx', desc: 'Premium Formula Sheets', txt: 'Access concise, high-yield formula sheets for rapid revision.' },
  { name: 'MindMap.jsx', desc: 'Interactive Mind Maps', txt: 'Visualize complex concepts and their connections with premium mind maps.' },
  { name: 'MyNotes.jsx', desc: 'My Notes & Chat', txt: 'Upload your personal notes and chat with them using the AI Tutor.' },
  { name: 'WeakTopics.jsx', desc: 'Weak Topics Analysis', txt: 'AI pinpoints your exact weaknesses and generates a custom roadmap to fix them.' }
];

files.forEach(f => {
  const p = path.join(__dirname, '../src/pages', f.name);
  if (!fs.existsSync(p)) return;
  
  let content = fs.readFileSync(p, 'utf-8');
  
  if (!content.includes('PremiumGate')) {
    // Add import right after the first line (React import)
    const lines = content.split('\n');
    const importIdx = lines.findIndex(l => l.startsWith('import'));
    if (importIdx !== -1) {
      lines.splice(importIdx + 1, 0, `import PremiumGate from '../components/PremiumGate'`);
      content = lines.join('\n');
    }
    
    // Find the main return (
    content = content.replace(/return\s*\(\s*<div\s+className="page-body"/, `return (\n    <PremiumGate featureName="${f.desc}" description="${f.txt}">\n      <div className="page-body"`);
    
    // Replace the final `  )\n}` with closing PremiumGate
    content = content.replace(/\)\n}\n?$/, '    </PremiumGate>\n  )\n}\n');
    
    fs.writeFileSync(p, content);
    console.log('Wrapped ' + f.name);
  }
});
