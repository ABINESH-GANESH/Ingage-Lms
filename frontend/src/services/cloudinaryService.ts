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
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/${resourceType}/upload`;
  const response = await axios.post<CloudinaryUploadResult>(endpoint, formData, {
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

export async function uploadToCloudinary(
  file: File,
  options: UploadOptions = {}
): Promise<CloudinaryUploadResult> {
  const { folder = 'ingage_lms', resourceType = 'auto', onProgress } = options;

  // Large files exceed Vercel's 4.5MB body limit, so upload directly to Cloudinary
  if (file.size > SERVERLESS_SAFE_UPLOAD_BYTES) {
    try {
      return await uploadDirectToCloudinary(file, folder, resourceType, onProgress);
    } catch {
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
    console.warn('Backend API upload encountered an issue, attempting direct Cloudinary fallback:', backendError?.message);

    // 2. Fallback: Direct Cloudinary client-side upload with preset
    try {
      return await uploadDirectToCloudinary(file, folder, resourceType, onProgress);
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
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return uploadToCloudinary(file, {
    folder: 'ingage_lms/videos',
    resourceType: 'video',
    onProgress,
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

