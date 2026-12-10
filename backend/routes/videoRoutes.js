const express = require('express');
const multer = require('multer');
const path = require('path');
const {
  getVideoTranscript,
  updateVideoTranscript,
  getVideoCaptionsVtt,
  importVideoTranscript,
  generateVideoTranscript,
  generatePreviewTranscript,
} = require('../controllers/videoTranscriptController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Memory upload specifically for .vtt / .srt subtitle files
const subtitleUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext === '.vtt' || ext === '.srt') {
      return cb(null, true);
    }
    return cb(new Error('Only .vtt and .srt subtitle files are supported.'), false);
  },
});

const handleSubtitleFile = (req, res, next) => {
  subtitleUpload.any()(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid subtitle upload.',
      });
    }
    if (Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files.find((f) => f.fieldname === 'file') || req.files[0];
    }
    next();
  });
};

router.post(
  '/transcript/generate-preview',
  protect,
  authorize('admin', 'instructor', 'faculty'),
  generatePreviewTranscript
);
router.get('/:id/transcript', getVideoTranscript);
router.put(
  '/:id/transcript',
  protect,
  authorize('admin', 'instructor', 'faculty'),
  updateVideoTranscript
);
router.post(
  '/:id/transcript/generate',
  protect,
  authorize('admin', 'instructor', 'faculty'),
  generateVideoTranscript
);
router.get('/:id/captions.vtt', getVideoCaptionsVtt);
router.post(
  '/:id/transcript/import',
  protect,
  authorize('admin', 'instructor', 'faculty'),
  handleSubtitleFile,
  importVideoTranscript
);

module.exports = router;
