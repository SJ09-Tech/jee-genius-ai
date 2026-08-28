const fs = require('fs');
const pdf = require('pdf-parse');
const pdfPath = '../jee database/extracted/kech101.pdf';

async function test() {
  const dataBuffer = fs.readFileSync(pdfPath);
  try {
    const fn = typeof pdf === 'function' ? pdf : (pdf.PDFParse || pdf.default);
    if (!fn) throw new Error('No function found');
    const pdfData = await fn(dataBuffer);
    console.log('Success, text length:', pdfData.text.length);
  } catch (err) {
    console.error('Error:', err);
  }
}
test();
