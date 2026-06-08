const fs = require('fs');

const files = [
  'src/pages/MockTest.jsx',
  'src/pages/ShortNotes.jsx',
  'src/pages/PYQAnalyzer.jsx',
  'src/pages/NewsBoard.jsx',
  'src/pages/MindMap.jsx',
  'src/pages/FormulaSheet.jsx',
  'src/pages/AITutor.jsx',
  'src/components/QueryLimitBanner.jsx'
];

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  content = content.replace(/from '\.\.\/utils\/gemini'/g, "from '../utils/aiCore'");
  fs.writeFileSync(f, content);
});

let aiCore = fs.readFileSync('src/utils/aiCore.js', 'utf8');
aiCore = aiCore.replace(/Gemini/g, "SJ Tech Core");
aiCore = aiCore.replace(/gemini/g, "sjtech");
fs.writeFileSync('src/utils/aiCore.js', aiCore);

console.log('done');
