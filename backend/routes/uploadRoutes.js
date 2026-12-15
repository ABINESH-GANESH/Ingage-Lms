const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect } = require('../middleware/auth');
const {
  uploadMedia,
  uploadCourseVideo,
  uploadDoc,
  uploadAssignmentSubmission,
  uploadCourseImage,
  deleteMedia,
  deleteMediaByUrl,
  streamPdf,
  proxyImage,
  getUploadSignature,
} = require('../controllers/uploadController');

// Universal file normalizer for Multer: accepts any field name (file, image, video, document, etc.) without throwing LIMIT_UNEXPECTED_FILE
const flexibleUpload = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'File upload error' });
    }
    // Normalize req.file from req.files so all downstream controllers continue working seamlessly
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    next();
  });
};

// All file uploads can use these endpoints
router.get('/signature', getUploadSignature);
router.get('/stream-pdf', streamPdf);
router.get('/proxy-image', proxyImage);
router.post('/', flexibleUpload, uploadMedia);
router.post('/video', flexibleUpload, uploadCourseVideo);
router.post('/document', flexibleUpload, uploadDoc);
router.post('/submission', protect, flexibleUpload, uploadAssignmentSubmission);
router.post('/image', flexibleUpload, uploadCourseImage);
router.post('/delete-by-url', protect, deleteMediaByUrl);
router.delete('/:publicId', protect, deleteMedia);

module.exports = router;

