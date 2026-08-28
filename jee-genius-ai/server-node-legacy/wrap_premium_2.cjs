const fs = require('fs');
const path = require('path');

const files = [
  { name: 'Analytics.jsx', desc: 'Advanced Analytics', txt: 'Unlock deep insights, performance tracking, and weak topic identification to skyrocket your JEE score.' },
  { name: 'StudyPlanner.jsx', desc: 'AI Study Planner', txt: 'Get a personalized daily schedule that adapts to your weak areas and maximizes your retention.' },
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
    
    // Replace the final closing div and component end
    content = content.replace(/<\/div>\s*\n\s*\)\n\s*}\s*$/, '    </div>\n    </PremiumGate>\n  )\n}\n');
    
    fs.writeFileSync(p, content);
    console.log('Wrapped ' + f.name);
  }
});
