const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const pages = new Map();

app.get('/', (req, res) => {
  res.send('ExamMaster Print & PDF Server Running!');
});

app.post('/create-print', (req, res) => {
  const { html } = req.body;
  if (!html) return res.status(400).json({ error: 'Missing HTML' });
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  pages.set(id, html);
  setTimeout(() => pages.delete(id), 15 * 60 * 1000);
  res.json({ success: true, printUrl: `https://${req.get('host')}/print/${id}` });
});

app.get('/print/:id', (req, res) => {
  const html = pages.get(req.params.id);
  if (!html) return res.status(404).send('Link expired. Please click PDF button again.');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
