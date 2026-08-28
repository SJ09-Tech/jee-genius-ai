const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
const path = require('path');

// Serve static NCERT PDFs directly from the local folder
app.use('/ncert-pdfs', express.static(path.join(__dirname, '../jee database')));
app.use('/uploads', express.static(path.join(__dirname, '../jee database/uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/knowledge', require('./routes/knowledge'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/ncert', require('./routes/ncert'));
app.use('/api/marketplace', require('./routes/marketplace'));
app.use('/api/system', require('./routes/system'));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'SJ Tech Server is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
