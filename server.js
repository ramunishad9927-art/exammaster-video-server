const express = require('express');
const cors = require('cors');
const multer = require('multer');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');

ffmpeg.setFfmpegPath(ffmpegPath);

const app = express();
app.use(cors());

const outDir = '/tmp/merged';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
app.use('/files', express.static(outDir));

const upload = multer({ dest: '/tmp/uploads/', limits: { fileSize: 100 * 1024 * 1024 } });

app.get('/', (req, res) => {
  res.send('ExamMaster Video + Audio Merger Server is Running!');
});

app.post('/merge', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), (req, res) => {
  if (!req.files || !req.files.video || !req.files.audio) {
    return res.status(400).json({ error: 'Video and Audio files are required.' });
  }

  const videoPath = req.files.video[0].path;
  const audioPath = req.files.audio[0].path;
  const fileName = `ExamMaster_Lecture_${Date.now()}.mp4`;
  const outputPath = path.join(outDir, fileName);

  ffmpeg()
    .input(videoPath)
    .input(audioPath)
    .outputOptions([
      '-c:v libx264',
      '-preset ultrafast',
      '-pix_fmt yuv420p',
      '-c:a aac',
      '-b:a 128k',
      '-movflags +faststart',
      '-shortest'
    ])
    .save(outputPath)
    .on('end', () => {
      fs.unlink(videoPath, () => {});
      fs.unlink(audioPath, () => {});
      setTimeout(() => fs.unlink(outputPath, () => {}), 10 * 60 * 1000);
      const fileUrl = `${req.protocol}://${req.get('host')}/files/${fileName}`;
      res.json({ success: true, downloadUrl: fileUrl });
    })
    .on('error', (err) => {
      console.error('FFmpeg error:', err);
      fs.unlink(videoPath, () => {});
      fs.unlink(audioPath, () => {});
      res.status(500).json({ error: err.message });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
