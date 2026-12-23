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

const upload = multer({ dest: '/tmp/uploads/' });

app.get('/', (req, res) => {
  res.send('ExamMaster Video + Audio Merger Server is Running!');
});

app.post('/merge', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), (req, res) => {
  if (!req.files || !req.files.video || !req.files.audio) {
    return res.status(400).json({ error: 'Video and Audio files are both required.' });
  }

  const videoPath = req.files.video[0].path;
  const audioPath = req.files.audio[0].path;
  const outputPath = path.join('/tmp', `merged_${Date.now()}.mp4`);

  ffmpeg()
    .input(videoPath)
    .input(audioPath)
    .outputOptions([
      '-c:v libx264',
      '-preset ultrafast',
      '-pix_fmt yuv420p',
      '-c:a aac',
      '-b:a 128k',
      '-shortest'
    ])
    .save(outputPath)
    .on('end', () => {
      res.download(outputPath, 'ExamMaster_SmartBoard_Lecture.mp4', (err) => {
        fs.unlink(videoPath, () => {});
        fs.unlink(audioPath, () => {});
        fs.unlink(outputPath, () => {});
      });
    })
    .on('error', (err) => {
      console.error('FFmpeg error:', err);
      fs.unlink(videoPath, () => {});
      fs.unlink(audioPath, () => {});
      res.status(500).json({ error: 'Failed to merge video and audio' });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
