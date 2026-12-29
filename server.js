const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const pdfDir = '/tmp/pdfs';
if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });

app.get('/', (req, res) => {
  res.send('ExamMaster Direct PDF Server is Running!');
});

app.post('/store-pdf', (req, res) => {
  const { base64, filename } = req.body;
  if (!base64) return res.status(400).json({ error: 'Missing PDF data' });
  const cleanName = (filename || `ExamMaster_${Date.now()}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const id = `${Date.now()}_${cleanName}`;
  const filePath = path.join(pdfDir, id);
  const pureBase64 = base64.replace(/^data:application\/pdf;base64,/, '');
  fs.writeFileSync(filePath, Buffer.from(pureBase64, 'base64'));
  setTimeout(() => fs.unlink(filePath, () => {}), 15 * 60 * 1000);
  const downloadUrl = `https://${req.get('host')}/download-pdf/${id}`;
  res.json({ success: true, downloadUrl });
});

app.get('/download-pdf/:id', (req, res) => {
  const filePath = path.join(pdfDir, req.params.id);
  if (!fs.existsSync(filePath)) return res.status(404).send('Expired');
  const cleanDownloadName = req.params.id.replace(/^\d+_/, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${cleanDownloadName}"`);
  res.sendFile(filePath);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PDF Server running on port ${PORT}`));
