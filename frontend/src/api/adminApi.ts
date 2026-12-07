import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ingage_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Dashboard & Analytics
export async function getDashboardOverview() {
  const res = await api.get('/admin/dashboard');
  return res.data;
}

export async function getDashboardAnalytics() {
  const res = await api.get('/admin/analytics');
  return res.data;
}

export async function getLatestCourses() {
  const res = await api.get('/admin/latest-courses');
  return res.data;
}

export async function getRecentActivity() {
  const res = await api.get('/admin/recent-activity');
  return res.data;
}

// User Management
export async function getAdminUsers(search?: string) {
  try {
    const params: Record<string, string> = {};
    if (search && search.trim()) params.search = search.trim();
    const res = await api.get('/admin/users', { params });
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.users)) return res.data.users;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function getAdminUserStats() {
  const res = await api.get('/admin/users/stats');
  return res.data;
}

export async function getAdminUserDetails(id: string) {
  const res = await api.get(`/admin/users/${id}`);
  return res.data;
}

export async function updateAdminUser(id: string, payload: Record<string, any>) {
  const res = await api.put(`/admin/users/${id}`, payload);
  return res.data;
}

export async function updateAdminUserStatus(id: string, active: boolean) {
  const res = await api.put(`/admin/users/${id}/status`, { active });
  return res.data;
}

export async function updateAdminUserRole(id: string, role: string) {
  const res = await api.put(`/admin/users/${id}/role`, { role });
  return res.data;
}

export async function deleteOrDeactivateAdminUser(id: string) {
  const res = await api.delete(`/admin/users/${id}`);
  return res.data;
}

// Course Management
export async function getAdminCourses(search?: string, status?: string, category?: string) {
  try {
    const params: Record<string, string> = {};
    if (search && search.trim()) params.search = search.trim();
    if (status && status !== 'ALL') params.status = status;
    if (category && category !== 'ALL') params.category = category;
    const res = await api.get('/admin/courses', { params });
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.courses)) return res.data.courses;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function getAdminCourseById(id: number | string) {
  const res = await api.get(`/admin/courses/${id}`);
  return res.data;
}

export async function createAdminCourse(payload: Record<string, any>) {
  const res = await api.post('/admin/courses', payload);
  return res.data;
}

export async function updateAdminCourse(id: number | string, payload: Record<string, any>) {
  const res = await api.put(`/admin/courses/${id}`, payload);
  return res.data;
}

export async function publishAdminCourse(id: number | string) {
  const res = await api.post(`/admin/courses/${id}/publish`);
  return res.data;
}

export async function unpublishAdminCourse(id: number | string) {
  const res = await api.post(`/admin/courses/${id}/unpublish`);
  return res.data;
}

export async function archiveAdminCourse(id: number | string) {
  const res = await api.post(`/admin/courses/${id}/archive`);
  return res.data;
}

export async function deleteAdminCourse(id: number | string) {
  const res = await api.delete(`/admin/courses/${id}`);
  return res.data;
}

export async function getCourseAnalytics(courseId: number | string) {
  const res = await api.get(`/admin/courses/${courseId}/analytics`);
  return res.data;
}

export async function getCourseStudents(courseId: number | string) {
  const res = await api.get(`/admin/courses/${courseId}/students`);
  return res.data;
}

export interface AdminCategoryItem {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  displayOrder?: number;
  active: boolean;
  coursesCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export async function getCourseCategories() {
  const res = await api.get('/admin/categories');
  return res.data;
}

export async function getAdminCategories(search?: string, status?: string): Promise<AdminCategoryItem[]> {
  try {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (status && status !== 'ALL') params.status = status;
    const res = await api.get('/admin/categories', { params });
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.categories)) return res.data.categories;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function createCourseCategory(payload: { name: string; slug?: string; description?: string }) {
  const res = await api.post('/admin/categories', payload);
  return res.data;
}

export async function createAdminCategory(payload: {
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  displayOrder?: number;
  active?: boolean;
}) {
  const res = await api.post('/admin/categories', payload);
  return res.data;
}

export async function updateAdminCategory(
  id: number,
  payload: {
    name?: string;
    slug?: string;
    description?: string;
    icon?: string;
    displayOrder?: number;
    active?: boolean;
  }
) {
  const res = await api.put(`/admin/categories/${id}`, payload);
  return res.data;
}

export async function toggleAdminCategoryStatus(id: number, active: boolean) {
  const res = await api.patch(`/admin/categories/${id}/status`, { active });
  return res.data;
}

export async function deleteAdminCategory(id: number) {
  const res = await api.delete(`/admin/categories/${id}`);
  return res.data;
}

// Media Upload
export async function uploadCourseImageApi(file: File): Promise<{
  success: boolean;
  url: string;
  secure_url?: string;
  public_id?: string;
  format?: string;
}> {
  // First attempt: /upload/image with 'image' field
  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', 'ingage_lms/courses');

    const res = await api.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  } catch {
    // Fallback attempt: /upload with 'file' field
    const fallbackData = new FormData();
    fallbackData.append('file', file);
    fallbackData.append('folder', 'ingage_lms/courses');

    const res = await api.post('/upload', fallbackData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  }
}

export async function uploadMediaFile(file: File, category: 'video' | 'thumbnail' | 'document') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category);

  const res = await api.post('/admin/media/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

// Payments & Orders
export async function getAdminPayments() {
  try {
    const res = await api.get('/admin/payments');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.payments)) return res.data.payments;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function getAdminOrders() {
  try {
    const res = await api.get('/admin/orders');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.orders)) return res.data.orders;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

// Discounts
export async function getAdminDiscounts() {
  try {
    const res = await api.get('/admin/discounts');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.discounts)) return res.data.discounts;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function createAdminDiscount(payload: Record<string, any>) {
  const res = await api.post('/admin/discounts', payload);
  return res.data;
}

export async function updateAdminDiscount(id: number | string, payload: Record<string, any>) {
  const res = await api.put(`/admin/discounts/${id}`, payload);
  return res.data;
}

export async function toggleAdminDiscountStatus(id: number | string, active: boolean) {
  const res = await api.put(`/admin/discounts/${id}/status`, { active });
  return res.data;
}

export async function deleteAdminDiscount(id: number | string) {
  const res = await api.delete(`/admin/discounts/${id}`);
  return res.data;
}

export async function getDiscountAnalytics() {
  const res = await api.get('/admin/discounts/analytics');
  return res.data;
}

export async function validateCouponCode(couponCode: string, amount: number) {
  const res = await api.post('/discounts/validate', { couponCode, amount });
  return res.data;
}

// Course Progress
export async function getAdminProgress(search?: string, courseId?: number | string, status?: string) {
  const params: Record<string, string> = {};
  if (search && search.trim()) params.search = search.trim();
  if (courseId) params.courseId = courseId.toString();
  if (status && status !== 'ALL') params.status = status;
  const res = await api.get('/admin/progress', { params });
  return res.data;
}

// Progress endpoints now live in learningWorkflowApi.ts (/api/activities/:id/...)

// Certificates
export async function getAdminCertificates() {
  try {
    const res = await api.get('/admin/certificates');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.certificates)) return res.data.certificates;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export function getCertificateDownloadUrl(certificateIdOrCode: number | string, isPublic = false) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  if (isPublic) {
    return `${baseUrl}/certificates/verify/${certificateIdOrCode}/download`;
  }
  return `${baseUrl}/admin/certificates/${certificateIdOrCode}/download`;
}

export async function verifyPublicCertificate(verificationCode: string) {
  const res = await api.get(`/certificates/verify/${verificationCode}`);
  return res.data;
}

// Careers Management
export async function getAdminCareers() {
  try {
    const res = await api.get('/admin/careers');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.careers)) return res.data.careers;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function createAdminCareer(payload: Record<string, any>) {
  const res = await api.post('/admin/careers', payload);
  return res.data;
}

export async function updateAdminCareer(id: number | string, payload: Record<string, any>) {
  const res = await api.put(`/admin/careers/${id}`, payload);
  return res.data;
}

export async function deleteAdminCareer(id: number | string) {
  const res = await api.delete(`/admin/careers/${id}`);
  return res.data;
}

export async function assignCourseToCareer(
  careerId: number | string,
  courseId: number | string,
  options?: { sequenceOrder?: number; included?: boolean; requiredForCompletion?: boolean }
) {
  const payload: Record<string, boolean | number> = {};
  if (options?.sequenceOrder !== undefined) payload.sequenceOrder = options.sequenceOrder;
  if (options?.included !== undefined) payload.included = options.included;
  if (options?.requiredForCompletion !== undefined) payload.requiredForCompletion = options.requiredForCompletion;
  const res = await api.post(`/admin/careers/${careerId}/assign-course/${courseId}`, payload);
  return res.data;
}

export async function removeCourseFromCareer(careerId: number | string, courseId: number | string) {
  const res = await api.delete(`/admin/careers/${careerId}/remove-course/${courseId}`);
  return res.data;
}

export async function toggleCareerPublish(id: number | string, published: boolean) {
  const res = await api.put(`/admin/careers/${id}/publish`, { published });
  return res.data;
}

export async function toggleCareerStatus(id: number | string, active: boolean) {
  const res = await api.put(`/admin/careers/${id}/status`, { active });
  return res.data;
}

// Project Management
export async function getAdminProjects() {
  try {
    const res = await api.get('/admin/projects');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.projects)) return res.data.projects;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

export async function getAdminProjectById(id: number | string) {
  const res = await api.get(`/admin/projects/${id}`);
  return res.data;
}

export async function getAdminProjectStats() {
  const res = await api.get('/admin/projects/stats');
  return res.data;
}

export async function createAdminProject(payload: Record<string, any>) {
  const res = await api.post('/admin/projects', payload);
  return res.data;
}

export async function updateAdminProject(id: number | string, payload: Record<string, any>) {
  const res = await api.put(`/admin/projects/${id}`, payload);
  return res.data;
}

export async function toggleProjectStatus(id: number | string, active: boolean) {
  const res = await api.put(`/admin/projects/${id}/status`, { active });
  return res.data;
}

export async function toggleProjectPublish(id: number | string, published: boolean) {
  const res = await api.put(`/admin/projects/${id}/publish`, { published });
  return res.data;
}

export async function deleteAdminProject(id: number | string) {
  const res = await api.delete(`/admin/projects/${id}`);
  return res.data;
}

// Activity Logs
export async function getAdminActivityLogs() {
  try {
    const res = await api.get('/admin/activity');
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.logs)) return res.data.logs;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  } catch {
    return [];
  }
}

// Platform Settings & Administration
export async function getAdminSettings() {
  const res = await api.get('/admin/settings');
  return res.data;
}

export async function updateAdminSettings(payload: Record<string, any>) {
  const res = await api.put('/admin/settings', payload);
  return res.data;
}

export async function updateAdminGeneralSettings(payload: Record<string, any>) {
  const res = await api.put('/admin/settings/general', payload);
  return res.data;
}

export async function updateAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const res = await api.put('/admin/settings/security/password', payload);
  return res.data;
}

export async function sendAdminTestEmail(recipientEmail: string) {
  const res = await api.post('/admin/settings/email/test', { recipientEmail });
  return res.data;
}

export async function getAdminSystemInfo() {
  const res = await api.get('/admin/settings/system');
  return res.data;
}

export async function uploadAdminAvatar(file: File) {
  const formData = new FormData();
  formData.append('image', file);
  const res = await api.post('/users/profile/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}
