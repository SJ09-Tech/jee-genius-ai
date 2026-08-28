const fs = require('fs');
const path = require('path');

const files = ['Analytics.jsx', 'StudyPlanner.jsx', 'FormulaSheet.jsx', 'MindMap.jsx', 'MyNotes.jsx', 'WeakTopics.jsx'];

files.forEach(f => {
  const p = path.join(__dirname, '../src/pages', f);
  if (!fs.existsSync(p)) return;
  
  let content = fs.readFileSync(p, 'utf-8');
  
  // check if it ends with PremiumGate
  if (!content.includes('</PremiumGate>')) {
    content = content.replace(/(\s*<\/[a-zA-Z0-9]+>)?\s*\n\s*\)\n\s*}\s*$/, match => {
      // Find the last closing tag, if any
      return `\n    </PremiumGate>\n  )\n}\n`;
    });
    fs.writeFileSync(p, content);
    console.log('Fixed ' + f);
  }
});
