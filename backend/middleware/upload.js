const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Ensure upload directories exist (use writable /tmp on serverless runtimes like Vercel)
const localUploadDir = path.join(__dirname, '../uploads');
const tempUploadDir = path.join(os.tmpdir(), 'ingage-uploads');
let uploadDir = process.env.VERCEL ? tempUploadDir : localUploadDir;

try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch {
  uploadDir = tempUploadDir;
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
}

const avatarDir = path.join(uploadDir, 'avatars');
const thumbnailDir = path.join(uploadDir, 'thumbnails');
const submissionDir = path.join(uploadDir, 'submissions');
const resourceDir = path.join(uploadDir, 'resources');

[avatarDir, thumbnailDir, submissionDir, resourceDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Disk storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'avatar') {
      cb(null, avatarDir);
    } else if (file.fieldname === 'thumbnail') {
      cb(null, thumbnailDir);
    } else if (file.fieldname === 'submission') {
      cb(null, submissionDir);
    } else {
      cb(null, resourceDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|webp|svg|gif/;
  const allowedDocTypes = /pdf|zip|docx|doc|ppt|pptx|txt|mp4|webm|mov|mkv|avi|rar|7z|tar|gz/;

  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const isImage = allowedImageTypes.test(ext);
  const isDoc = allowedDocTypes.test(ext);

  if (isImage || isDoc) {
    cb(null, true);
  } else {
    cb(new Error(`File type .${ext} is not supported.`), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 250 * 1024 * 1024 }, // 250MB limit for HD videos & large datasets
  fileFilter,
});

// Universal wrapper for upload.single: accepts any field name (file, image, avatar, submission, etc.)
// and handles multi-field form data without throwing MulterError: Unexpected field (LIMIT_UNEXPECTED_FILE)
upload.single = function (expectedField) {
  const anyMiddleware = upload.any();
  return (req, res, next) => {
    anyMiddleware(req, res, (err) => {
      if (err) {
        return next(err);
      }
      if (Array.isArray(req.files) && req.files.length > 0) {
        req.file = req.files.find((f) => f.fieldname === expectedField) || req.files[0];
      }
      next();
    });
  };
};

module.exports = upload;

