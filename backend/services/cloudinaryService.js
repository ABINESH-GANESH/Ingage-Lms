const { cloudinary } = require('../config/cloudinary');
const streamifier = require('stream');

/**
 * Upload a stream or buffer to Cloudinary
 */
const uploadStream = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });

    const readable = new streamifier.Readable();
    readable._read = () => {};
    readable.push(buffer);
    readable.push(null);
    readable.pipe(stream);
  });
};

/**
 * 1. Upload Video (Course Lessons, Previews)
 * Handles large video files with chunked upload and streaming optimization
 */
const uploadVideo = async (filePathOrBuffer, options = {}) => {
  const uploadOptions = {
    resource_type: 'video',
    folder: options.folder || 'ingage_lms/videos',
    chunk_size: 6000000, // 6MB chunk for large video uploads
    eager: [
      { format: 'mp4', video_codec: 'h264', quality: 'auto' },
    ],
    eager_async: true,
    ...options,
  };

  if (Buffer.isBuffer(filePathOrBuffer)) {
    return await uploadStream(filePathOrBuffer, uploadOptions);
  }
  return await cloudinary.uploader.upload(filePathOrBuffer, uploadOptions);
};

/**
 * 2. Upload Document (PDFs, DOCX, Course Syllabus, Notes)
 */
const uploadDocument = async (filePathOrBuffer, options = {}) => {
  const uploadOptions = {
    resource_type: 'raw',
    folder: options.folder || 'ingage_lms/documents',
    use_filename: true,
    unique_filename: true,
    ...options,
  };

  if (Buffer.isBuffer(filePathOrBuffer)) {
    return await uploadStream(filePathOrBuffer, uploadOptions);
  }
  return await cloudinary.uploader.upload(filePathOrBuffer, uploadOptions);
};

/**
 * 3. Upload Raw/Archive Files (ZIP submissions, code packages)
 */
const uploadRawFile = async (filePathOrBuffer, options = {}) => {
  const uploadOptions = {
    resource_type: 'raw',
    folder: options.folder || 'ingage_lms/submissions',
    use_filename: true,
    unique_filename: true,
    ...options,
  };

  if (Buffer.isBuffer(filePathOrBuffer)) {
    return await uploadStream(filePathOrBuffer, uploadOptions);
  }
  return await cloudinary.uploader.upload(filePathOrBuffer, uploadOptions);
};

/**
 * 4. Upload Image (Thumbnails, User Avatars, Badges)
 */
const uploadImage = async (filePathOrBuffer, options = {}) => {
  const uploadOptions = {
    resource_type: 'image',
    folder: options.folder || 'ingage_lms/images',
    transformation: [
      { quality: 'auto', fetch_format: 'auto' },
    ],
    ...options,
  };

  if (Buffer.isBuffer(filePathOrBuffer)) {
    return await uploadStream(filePathOrBuffer, uploadOptions);
  }
  return await cloudinary.uploader.upload(filePathOrBuffer, uploadOptions);
};

/**
 * 5. Upload Certificate Document / PDF
 */
const uploadCertificate = async (filePathOrBuffer, options = {}) => {
  const uploadOptions = {
    resource_type: 'raw',
    folder: options.folder || 'ingage_lms/certificates',
    use_filename: true,
    unique_filename: true,
    ...options,
  };

  if (Buffer.isBuffer(filePathOrBuffer)) {
    return await uploadStream(filePathOrBuffer, uploadOptions);
  }
  return await cloudinary.uploader.upload(filePathOrBuffer, uploadOptions);
};

/**
 * 6. Delete file from Cloudinary by public ID
 */
const deleteFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return null;
  return await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
};

/**
 * Parse a Cloudinary delivery URL into { publicId, resourceType }.
 * Returns null for non-Cloudinary URLs (e.g., YouTube, external links).
 */
const extractCloudinaryAsset = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;

  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.toLowerCase().includes('cloudinary.com')) return null;

    // Expected pathname: /<cloudName>/<resourceType>/upload/[transformations/][v12345/]<publicId>[.ext]
    const match = parsed.pathname.match(/^\/[^/]+\/(image|video|raw)\/upload\/(.+)$/i);
    if (!match) return null;

    const resourceType = match[1].toLowerCase();
    let rest = match[2];

    // Strip leading transformation segments (e.g. f_mp3,br_64k or c_fill,w_400) and optional v123456 version segment
    const segments = rest.split('/').filter(Boolean);
    const versionIdx = segments.findIndex((seg) => /^v\d+$/.test(seg));
    if (versionIdx >= 0) {
      rest = segments.slice(versionIdx + 1).join('/');
    } else {
      const firstRealIdx = segments.findIndex(
        (seg) => !seg.includes(',') && !/^[a-z]{1,3}_[^/]+$/i.test(seg)
      );
      rest = (firstRealIdx >= 0 ? segments.slice(firstRealIdx) : segments).join('/');
    }

    if (!rest) return null;
    const decoded = decodeURIComponent(rest);

    // For 'raw' resources (PDF, PPT, DOCX, ZIP), Cloudinary public_id includes the file extension.
    // For 'image' and 'video' resources, public_id excludes the file extension.
    const publicId =
      resourceType === 'raw' ? decoded : decoded.replace(/\.[^/.]+$/, '');

    return publicId ? { publicId, resourceType } : null;
  } catch {
    return null;
  }
};

/**
 * Delete a single Cloudinary asset given its full URL.
 * Safe no-op for non-Cloudinary URLs or already-deleted assets.
 */
const deleteFileByUrl = async (url) => {
  const asset = extractCloudinaryAsset(url);
  if (!asset) return null;

  try {
    const res = await deleteFile(asset.publicId, asset.resourceType);
    // Fallback for raw files that might have been stored without extension
    if (res?.result === 'not found' && asset.resourceType === 'raw') {
      const noExt = asset.publicId.replace(/\.[^/.]+$/, '');
      if (noExt && noExt !== asset.publicId) {
        return await deleteFile(noExt, 'raw');
      }
    }
    return res;
  } catch (err) {
    console.warn(`[cloudinaryService] Failed to delete ${asset.resourceType}:${asset.publicId}:`, err.message);
    return null;
  }
};

/**
 * Delete multiple Cloudinary assets by URL (deduplicated, non-blocking on individual failures).
 */
const deleteFilesByUrls = async (urls = []) => {
  const uniqueUrls = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [urls])
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter(Boolean)
    )
  );
  if (uniqueUrls.length === 0) return [];
  return await Promise.allSettled(uniqueUrls.map((u) => deleteFileByUrl(u)));
};

/**
 * Helper: Smart dispatcher based on mimetype or file extension
 */
const uploadAny = async (filePathOrBuffer, originalName = '', mimetype = '', options = {}) => {
  const lowerName = originalName.toLowerCase();
  const lowerMime = mimetype.toLowerCase();

  if (
    lowerMime.startsWith('video/') ||
    lowerName.endsWith('.mp4') ||
    lowerName.endsWith('.webm') ||
    lowerName.endsWith('.mov') ||
    lowerName.endsWith('.avi') ||
    lowerName.endsWith('.mkv')
  ) {
    return await uploadVideo(filePathOrBuffer, options);
  }

  if (
    lowerMime.startsWith('image/') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp') ||
    lowerName.endsWith('.gif') ||
    lowerName.endsWith('.svg')
  ) {
    return await uploadImage(filePathOrBuffer, options);
  }

  if (
    lowerMime.includes('zip') ||
    lowerMime.includes('tar') ||
    lowerMime.includes('rar') ||
    lowerName.endsWith('.zip') ||
    lowerName.endsWith('.tar.gz') ||
    lowerName.endsWith('.rar') ||
    lowerName.endsWith('.7z')
  ) {
    return await uploadRawFile(filePathOrBuffer, options);
  }

  // Default to raw document (PDF, docx, etc.)
  return await uploadDocument(filePathOrBuffer, options);
};

module.exports = {
  cloudinary,
  uploadVideo,
  uploadDocument,
  uploadRawFile,
  uploadImage,
  uploadCertificate,
  deleteFile,
  extractCloudinaryAsset,
  deleteFileByUrl,
  deleteFilesByUrls,
  uploadAny,
};

