const path = require('path');
const fs = require('fs');
const axios = require('axios');
const {
  cloudinary,
  uploadVideo,
  uploadDocument,
  uploadRawFile,
  uploadImage,
  uploadCertificate,
  uploadAny,
  deleteFile,
  deleteFileByUrl,
  extractCloudinaryAsset,
} = require('../services/cloudinaryService');

// Helper to remove local file if Multer wrote to disk
const cleanLocalFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {
      // ignore unlink errors
    }
  }
};

// @desc    Generate signed Cloudinary upload parameters for fast direct browser-to-Cloudinary upload
// @route   GET /api/upload/signature
// @access  Public / Admin
exports.getUploadSignature = (req, res, next) => {
  try {
    const { cloudinary } = require('../config/cloudinary');
    const cfg = cloudinary.config();
    if (!cfg.cloud_name || !cfg.api_key || !cfg.api_secret) {
      return res.status(503).json({ success: false, message: 'Cloudinary is not configured.' });
    }
    const folder = String(req.query.folder || 'ingage_lms/videos');
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, cfg.api_secret);
    return res.status(200).json({
      success: true,
      cloudName: cfg.cloud_name,
      apiKey: cfg.api_key,
      timestamp,
      signature,
      folder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Universal upload endpoint (Videos, PDFs, ZIPs, Images)
// @route   POST /api/upload (or /api/admin/media/upload)
// @access  Private / Public
exports.uploadMedia = async (req, res, next) => {
  try {
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const folder = req.body.folder || 'ingage_lms/media';
    const filePath = req.file.path;
    const isDoc = req.file.mimetype?.includes('pdf') ||
      req.file.originalname?.toLowerCase().endsWith('.pdf') ||
      req.file.originalname?.toLowerCase().match(/\.(pdf|docx?|txt|pptx?)$/);

    try {
      const result = await uploadAny(filePath, req.file.originalname, req.file.mimetype, {
        folder,
      });

      // If it is a document, keep a local copy in uploads/resources as a backup
      // in case Cloudinary account has "PDF and ZIP files delivery" security restriction enabled
      let localUrl = '';
      if (isDoc && fs.existsSync(filePath)) {
        const fileName = path.basename(filePath);
        localUrl = `/uploads/resources/${fileName}`;
      } else {
        cleanLocalFile(filePath);
      }

      return res.status(200).json({
        success: true,
        url: localUrl || result.secure_url,
        secure_url: result.secure_url,
        localUrl,
        public_id: result.public_id,
        format: result.format,
        bytes: result.bytes,
        duration: result.duration || null,
        resource_type: result.resource_type,
        original_filename: req.file.originalname,
        message: 'File successfully uploaded',
      });
    } catch (cloudErr) {
      console.warn('Cloudinary uploadAny failed, falling back to local file:', cloudErr.message);
      if (filePath && fs.existsSync(filePath)) {
        const fileName = path.basename(filePath);
        const localUrl = `/api/uploads/resources/${fileName}`;
        return res.status(200).json({
          success: true,
          url: localUrl,
          secure_url: localUrl,
          videoUrl: localUrl,
          localUrl,
          original_filename: req.file.originalname,
          message: 'File stored locally',
        });
      }
      throw cloudErr;
    }
  } catch (error) {
    if (req.file?.path) cleanLocalFile(req.file.path);
    next(error);
  }
};

// @desc    Upload Course Video to Cloudinary
// @route   POST /api/upload/video (or /api/instructor/upload/video)
// @access  Private (Instructor / Admin)
exports.uploadCourseVideo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a video file' });
    }

    const folder = req.body.folder || 'ingage_lms/videos';
    const filePath = req.file.path;

    const result = await uploadVideo(filePath, { folder });
    cleanLocalFile(filePath);

    res.status(200).json({
      success: true,
      url: result.secure_url,
      videoUrl: result.secure_url,
      public_id: result.public_id,
      duration: result.duration,
      durationSeconds: Math.round(result.duration || 0),
      format: result.format,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      message: 'Course video successfully processed and stored on Cloudinary',
    });
  } catch (error) {
    console.warn('Cloudinary uploadVideo failed, falling back to local file storage:', error.message);
    if (req.file?.path && fs.existsSync(req.file.path)) {
      const fileName = path.basename(req.file.path);
      const localUrl = `/api/uploads/resources/${fileName}`;
      return res.status(200).json({
        success: true,
        url: localUrl,
        videoUrl: localUrl,
        secure_url: localUrl,
        localUrl,
        public_id: `local_video_${Date.now()}`,
        duration: 0,
        durationSeconds: 0,
        original_filename: req.file.originalname,
        message: 'Course video stored locally (Cloudinary fallback)',
      });
    }
    if (req.file?.path) cleanLocalFile(req.file.path);
    next(error);
  }
};

// @desc    Upload Document (PDF, Syllabus, Notes)
// @route   POST /api/upload/document
// @access  Private
exports.uploadDoc = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a document' });
    }

    const folder = req.body.folder || 'ingage_lms/documents';
    const filePath = req.file.path;

    const result = await uploadDocument(filePath, { folder });
    let localUrl = '';
    if (filePath && fs.existsSync(filePath)) {
      const fileName = path.basename(filePath);
      localUrl = `/api/uploads/resources/${fileName}`;
    } else {
      cleanLocalFile(filePath);
    }

    res.status(200).json({
      success: true,
      url: localUrl || result.secure_url,
      documentUrl: localUrl || result.secure_url,
      secure_url: result.secure_url,
      localUrl,
      public_id: result.public_id,
      format: result.format,
      bytes: result.bytes,
      original_filename: req.file.originalname,
      message: 'Document uploaded successfully',
    });
  } catch (error) {
    if (req.file?.path) cleanLocalFile(req.file.path);
    next(error);
  }
};

// @desc    Upload Student Assignment Submission (ZIP, PDF, DOCX)
// @route   POST /api/upload/submission
// @access  Private (Student)
exports.uploadAssignmentSubmission = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an assignment file' });
    }

    const folder = 'ingage_lms/submissions';
    const filePath = req.file.path;

    const result = await uploadRawFile(filePath, { folder });
    cleanLocalFile(filePath);

    res.status(200).json({
      success: true,
      url: result.secure_url,
      fileUrl: result.secure_url,
      fileName: req.file.originalname,
      public_id: result.public_id,
      bytes: result.bytes,
      message: 'Assignment submission successfully saved to Cloudinary',
    });
  } catch (error) {
    if (req.file?.path) cleanLocalFile(req.file.path);
    next(error);
  }
};

// @desc    Upload Course / Certificate Image
// @route   POST /api/upload/image
// @access  Private / Public
exports.uploadCourseImage = async (req, res, next) => {
  try {
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    const folder = req.body.folder || 'ingage_lms/thumbnails';
    const filePath = req.file.path;

    try {
      const result = await uploadImage(filePath, { folder });
      cleanLocalFile(filePath);

      return res.status(200).json({
        success: true,
        url: result.secure_url,
        imageUrl: result.secure_url,
        public_id: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        message: 'Image successfully uploaded to Cloudinary',
      });
    } catch (cloudError) {
      console.warn('Cloudinary uploadImage failed, falling back to local file:', cloudError.message);
      if (filePath && fs.existsSync(filePath)) {
        const fileName = path.basename(filePath);
        const subDir = req.file.fieldname === 'avatar' ? 'avatars' : 'resources';
        const localUrl = `/api/uploads/${subDir}/${fileName}`;
        return res.status(200).json({
          success: true,
          url: localUrl,
          imageUrl: localUrl,
          localUrl,
          message: 'Image stored locally',
        });
      }
      throw cloudError;
    }
  } catch (error) {
    if (req.file?.path) cleanLocalFile(req.file.path);
    next(error);
  }
};

// @desc    Delete media from Cloudinary
// @route   DELETE /api/upload/:publicId
// @access  Private
exports.deleteMedia = async (req, res, next) => {
  try {
    const { publicId } = req.params;
    const resourceType = req.query.resourceType || 'image';

    const result = await deleteFile(publicId, resourceType);
    res.status(200).json({
      success: true,
      message: 'File deleted from Cloudinary',
      result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete media from Cloudinary by full delivery URL
// @route   POST /api/upload/delete-by-url
// @access  Private
exports.deleteMediaByUrl = async (req, res, next) => {
  try {
    const url = req.body?.url || req.query?.url || '';
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ success: false, message: 'Media URL is required' });
    }
    const result = await deleteFileByUrl(url);
    res.status(200).json({
      success: true,
      message: 'Media deleted from Cloudinary',
      result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Stream or proxy PDF/document to bypass 3rd-party tracking prevention & Cloudinary 401 ACL blocks
// @route   GET /api/upload/stream-pdf?url=...
// @access  Public
exports.streamPdf = async (req, res, next) => {
  try {
    const rawUrl = req.query.url || req.query.src || '';
    if (!rawUrl) {
      return res.status(400).send('URL query parameter is required');
    }

    const cleanUrl = decodeURIComponent(rawUrl).split('?')[0].split('#')[0];
    const urlFilename = path.basename(cleanUrl);

    // 1. Check if the file exists directly in backend/uploads/resources/
    const resourceDir = path.join(__dirname, '../uploads/resources');
    const exactPath = path.join(resourceDir, urlFilename);
    if (fs.existsSync(exactPath)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${urlFilename}"`);
      return fs.createReadStream(exactPath).pipe(res);
    }

    // 2. If it's a Cloudinary URL with an appended suffix (e.g. file-1795161245726-62453060_amrazz.pdf),
    // extract the base prefix (e.g. file-1795161245726-62453060) and search uploads/resources
    const prefixMatch = urlFilename.match(/^(file-\d+-\d+)/);
    if (prefixMatch && fs.existsSync(resourceDir)) {
      const prefix = prefixMatch[1];
      const files = fs.readdirSync(resourceDir);
      const matchFile = files.find((f) => f.startsWith(prefix) && f.endsWith('.pdf'));
      if (matchFile) {
        const foundPath = path.join(resourceDir, matchFile);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${matchFile}"`);
        return fs.createReadStream(foundPath).pipe(res);
      }
    }

    // 3. Try fetching directly via HTTP/1.1 axios (with signed Cloudinary fallback if unsigned PDF delivery is blocked with 401/403/404)
    const fetchCandidates = [decodeURIComponent(rawUrl)];
    const clAsset = extractCloudinaryAsset(cleanUrl);
    if (clAsset) {
      const extMatch = cleanUrl.match(/\.([a-z0-9]+)$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'pdf';
      try {
        // Signed API download URL bypasses Cloudinary "Allow delivery of PDF and ZIP files" restriction
        const signedPrivateUrl = cloudinary.utils.private_download_url(clAsset.publicId, ext, {
          resource_type: clAsset.resourceType,
          type: 'upload',
          expires_at: Math.floor(Date.now() / 1000) + 300,
        });
        if (signedPrivateUrl) fetchCandidates.push(signedPrivateUrl);
      } catch {}
      try {
        const signedDeliveryUrl = cloudinary.url(clAsset.publicId, {
          resource_type: clAsset.resourceType,
          sign_url: true,
          secure: true,
        });
        if (signedDeliveryUrl) fetchCandidates.push(signedDeliveryUrl);
      } catch {}
    }

    const lowerName = urlFilename.toLowerCase();
    const defaultMime = lowerName.endsWith('.pptx')
      ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      : lowerName.endsWith('.ppt')
      ? 'application/vnd.ms-powerpoint'
      : 'application/pdf';

    for (const candidateUrl of fetchCandidates) {
      try {
        const remoteRes = await axios.get(candidateUrl, {
          responseType: 'arraybuffer',
          timeout: 30000,
          validateStatus: (s) => s >= 200 && s < 300,
        });
        res.setHeader('Content-Type', remoteRes.headers?.['content-type'] || defaultMime);
        res.setHeader('Content-Disposition', `inline; filename="${urlFilename}"`);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(Buffer.from(remoteRes.data));
      } catch {
        // try next candidate
      }
    }

    // 4. Fallback: return 404 with helpful message
    res.status(404).json({
      success: false,
      message: 'PDF document could not be loaded. Please re-upload the document or check Cloudinary settings.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Same-origin Cloudinary image proxy (prevents browser Tracking Prevention storage warnings)
// @route   GET /api/upload/proxy-image?url=...
// @access  Public
exports.proxyImage = async (req, res, next) => {
  try {
    const rawUrl = String(req.query.url || req.query.src || '').trim();
    if (!rawUrl) {
      return res.status(400).send('URL query parameter is required');
    }

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).send('Invalid image URL');
    }

    const host = parsed.hostname.toLowerCase();
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      (host !== 'res.cloudinary.com' && !host.endsWith('.cloudinary.com'))
    ) {
      return res.status(403).send('Unsupported image host');
    }

    const fetchFn =
      typeof globalThis.fetch === 'function'
        ? globalThis.fetch
        : (await import('node-fetch')).default;
    const remoteRes = await fetchFn(parsed.toString());
    if (!remoteRes.ok) {
      return res.status(remoteRes.status || 502).send('Failed to load remote image');
    }

    const contentType = remoteRes.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return res.status(400).send('URL did not return an image');
    }

    const buf = Buffer.from(await remoteRes.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    return res.status(200).send(buf);
  } catch (error) {
    next(error);
  }
};

