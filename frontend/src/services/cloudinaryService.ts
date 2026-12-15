import axios from 'axios';
import { getAccessibleImageUrl } from '../api/authApi';
import { API_BASE_URL } from '../utils/apiBase';

export const CLOUDINARY_CONFIG = {
  cloudName: 'a3mwhtqs',
  uploadPreset: 'ingage_lms',
  apiKey: '549925945189751',
};

export interface CloudinaryUploadResult {
  url: string;
  secure_url: string;
  public_id: string;
  format?: string;
  bytes?: number;
  duration?: number;
  resource_type?: string;
  original_filename?: string;
}

export interface UploadOptions {
  folder?: string;
  resourceType?: 'auto' | 'image' | 'video' | 'raw';
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * Upload any file (video, PDF, ZIP, image) to Cloudinary / LMS Media Storage.
 * Uses the authenticated backend API (/api/upload) as the primary, secure route.
 * Server-side signed uploads avoid browser CORS blocks, support 6MB chunking for large videos,
 * and seamlessly fallback to local disk storage (/uploads/resources) if Cloudinary is unavailable.
 */
const SERVERLESS_SAFE_UPLOAD_BYTES = 4 * 1024 * 1024; // Avoid Vercel's 4.5MB serverless request cap

async function uploadDirectToCloudinary(
  file: File,
  folder: string,
  resourceType: 'auto' | 'image' | 'video' | 'raw',
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/${resourceType}/upload`;
  const response = await axios.post<CloudinaryUploadResult>(endpoint, formData, {
    signal,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });

  return response.data;
}

const DIRECT_UPLOAD_LIMIT_BYTES = 95 * 1024 * 1024; // 95 MB single-request direct signed upload
const CHUNK_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB chunks for very large videos (> 95 MB)

type CachedSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  cachedAt: number;
};

const signatureCache = new Map<string, CachedSignature>();
const SIGNATURE_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes (Cloudinary signatures stay valid for 1 hour)

async function getCachedUploadSignature(folder: string, signal?: AbortSignal): Promise<CachedSignature> {
  const existing = signatureCache.get(folder);
  if (existing && Date.now() - existing.cachedAt < SIGNATURE_CACHE_TTL_MS) {
    return existing;
  }

  try {
    const sigRes = await axios.get<{
      success: boolean;
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
    }>(`${API_BASE_URL}/upload/signature`, {
      params: { folder },
      signal,
    });
    const entry: CachedSignature = {
      cloudName: sigRes.data.cloudName,
      apiKey: sigRes.data.apiKey,
      timestamp: sigRes.data.timestamp,
      signature: sigRes.data.signature,
      folder: sigRes.data.folder,
      cachedAt: Date.now(),
    };
    signatureCache.set(folder, entry);
    return entry;
  } catch (sigErr: any) {
    sigErr.__isSignatureError = true;
    throw sigErr;
  }
}

async function uploadSignedDirectToCloudinary(
  file: File,
  folder: string,
  resourceType: 'auto' | 'image' | 'video' | 'raw',
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, timestamp, signature, folder: signedFolder } = await getCachedUploadSignature(
    folder,
    signal
  );
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  // Single-request direct signed upload for files <= 95 MB (avoids sequential chunk round-trips)
  if (file.size <= DIRECT_UPLOAD_LIMIT_BYTES) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    if (signedFolder) formData.append('folder', signedFolder);

    const response = await axios.post<CloudinaryUploadResult>(endpoint, formData, {
      signal,
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
    return response.data;
  }

  // Chunked 5 MB direct signed upload for larger videos
  const uniqueUploadId = `ingage_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const totalBytes = file.size;
  let start = 0;
  let lastResult: CloudinaryUploadResult | null = null;

  while (start < totalBytes) {
    if (signal?.aborted) {
      throw new DOMException('Upload aborted', 'AbortError');
    }
    const end = Math.min(start + CHUNK_SIZE_BYTES, totalBytes);
    const chunk = file.slice(start, end);
    const formData = new FormData();
    formData.append('file', chunk);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    if (signedFolder) formData.append('folder', signedFolder);

    const chunkStart = start;
    const response = await axios.post<CloudinaryUploadResult>(endpoint, formData, {
      signal,
      headers: {
        'Content-Type': 'multipart/form-data',
        'X-Unique-Upload-Id': uniqueUploadId,
        'Content-Range': `bytes ${chunkStart}-${end - 1}/${totalBytes}`,
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const loadedSoFar = chunkStart + Math.min(progressEvent.loaded, end - chunkStart);
          onProgress(Math.min(99, Math.round((loadedSoFar * 100) / totalBytes)));
        }
      },
    });
    lastResult = response.data;
    start = end;
  }

  if (onProgress) onProgress(100);
  if (!lastResult) {
    throw new Error('Chunked upload completed without a response.');
  }
  return lastResult;
}

export async function uploadToCloudinary(
  file: File,
  options: UploadOptions = {}
): Promise<CloudinaryUploadResult> {
  const { folder = 'ingage_lms', resourceType = 'auto', onProgress, signal } = options;

  // Fast 1-hop signed direct upload to Cloudinary (ideal for videos and large files)
  if (resourceType === 'video' || file.size > SERVERLESS_SAFE_UPLOAD_BYTES) {
    try {
      return await uploadSignedDirectToCloudinary(file, folder, resourceType, onProgress, signal);
    } catch (signedErr: any) {
      if (signal?.aborted || axios.isCancel(signedErr) || signedErr?.code === 'ERR_CANCELED') {
        throw signedErr;
      }
      // Only fall back if the signature endpoint itself failed before upload started;
      // do not re-upload large files multiple times if Cloudinary already rejected/failed the transfer.
      if (!signedErr?.__isSignatureError) {
        throw signedErr;
      }
    }
  }

  // Fallback direct unsigned upload for large files if signature endpoint is unavailable
  if (file.size > SERVERLESS_SAFE_UPLOAD_BYTES) {
    try {
      return await uploadDirectToCloudinary(file, folder, resourceType, onProgress, signal);
    } catch (directErr: any) {
      if (signal?.aborted || axios.isCancel(directErr) || directErr?.code === 'ERR_CANCELED') {
        throw directErr;
      }
      // Fall through to backend attempt if direct preset fails locally
    }
  }

  // 1. Primary: Upload through authenticated backend API (/api/upload)
  try {
    const uploadEndpoint = `${API_BASE_URL}/upload`;

    const backendFormData = new FormData();
    backendFormData.append('file', file);
    if (folder) backendFormData.append('folder', folder);
    if (resourceType) backendFormData.append('resourceType', resourceType);

    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ingage_token') : null;
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await axios.post<any>(uploadEndpoint, backendFormData, {
      signal,
      headers,
      withCredentials: true,
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    const data = res.data;
    const rawUrl = data.secure_url || data.url || data.videoUrl || data.localUrl || '';
    const finalUrl = getAccessibleImageUrl(rawUrl) || rawUrl;

    return {
      url: finalUrl,
      secure_url: finalUrl,
      public_id: data.public_id || `media_${Date.now()}`,
      format: data.format,
      bytes: data.bytes || file.size,
      duration: data.duration,
      resource_type: data.resource_type || resourceType,
      original_filename: data.original_filename || file.name,
    };
  } catch (backendError: any) {
    if (signal?.aborted || axios.isCancel(backendError) || backendError?.code === 'ERR_CANCELED') {
      throw backendError;
    }
    console.warn('Backend API upload encountered an issue, attempting direct Cloudinary fallback:', backendError?.message);

    // 2. Fallback: Direct Cloudinary client-side upload with preset
    try {
      return await uploadDirectToCloudinary(file, folder, resourceType, onProgress, signal);
    } catch (directError: any) {
      // If both failed, provide a clear, helpful message
      const errorMsg =
        backendError?.response?.data?.message ||
        backendError?.message ||
        directError?.response?.data?.error?.message ||
        'Upload failed. Please try a smaller file or verify your connection.';
      throw new Error(errorMsg);
    }
  }
}

/**
 * Convenience helper for Course Video upload
 */
export async function uploadCourseVideo(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    folder: 'ingage_lms/videos',
    resourceType: 'video',
    onProgress,
    signal,
  });
}

/**
 * Convenience helper for Course Documents / PDF upload
 */
export async function uploadCourseDocument(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    folder: 'ingage_lms/documents',
    resourceType: 'raw',
    onProgress,
  });
}

/**
 * Convenience helper for Student Assignment Submission upload
 */
export async function uploadStudentSubmission(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    folder: 'ingage_lms/submissions',
    resourceType: 'raw',
    onProgress,
  });
}

/**
 * Convenience helper for Thumbnail / Avatar Image upload
 */
export async function uploadCourseImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    folder: 'ingage_lms/images',
    resourceType: 'image',
    onProgress,
  });
}

/**
 * Delete a Cloudinary-hosted asset by its URL (video, PDF, PPT, image).
 * Safe no-op for non-Cloudinary URLs.
 */
export async function deleteCloudinaryAssetByUrl(url?: string): Promise<void> {
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl || !cleanUrl.toLowerCase().includes('cloudinary.com')) return;

  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ingage_token') : null;
  await axios.post(
    `${API_BASE_URL}/upload/delete-by-url`,
    { url: cleanUrl },
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }
  );
}


