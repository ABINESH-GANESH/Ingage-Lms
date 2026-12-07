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

export interface CourseJobData {
  id: string;
  _id?: string;
  courseId: string;
  courseTitle?: string;
  courseSlug?: string;
  title: string;
  company: string;
  description: string;
  requiredSkills: string[];
  minSalary?: string;
  maxSalary?: string;
  location: string;
  employmentType: string;
  experienceLevel: string;
  minEligibilityPercentage: number;
  applicationLink: string;
  active: boolean;
  published?: boolean;
  isEligible?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourseJobsResponse {
  success: boolean;
  courseId: string;
  courseTitle: string;
  studentProgressPercentage: number;
  isCourseCompleted: boolean;
  totalJobsCount: number;
  eligibleJobsCount: number;
  jobs: CourseJobData[];
  eligibleJobs: CourseJobData[];
}

export interface LessonCelebrationPayload {
  isFirstCompletion: boolean;
  isModuleCompleted?: boolean;
  moduleJustCompleted?: boolean;
  progressPercentage: number;
  moduleProgressPercentage?: number;
  completedCount: number;
  totalCount: number;
  completedRequiredCount?: number;
  totalRequiredCount?: number;
  completedModulesCount?: number;
  totalModulesCount?: number;
  isCourseCompleted: boolean;
  courseId: string;
  moduleId?: string;
  moduleTitle?: string;
  courseTitle: string;
  completedLessonTitle: string;
  activityId: string;
  eligibleJobs: CourseJobData[];
  totalEligibleCount: number;
  allCourseJobs: Array<{
    id: string;
    _id?: string;
    title: string;
    company: string;
    minEligibilityPercentage: number;
    isEligible: boolean;
    applicationLink: string;
  }>;
}

/**
 * Fetch all active jobs for a course with student eligibility flag
 */
export async function getCourseJobs(courseId: string): Promise<CourseJobsResponse> {
  const res = await api.get(`/courses/${encodeURIComponent(courseId)}/jobs`);
  return res.data;
}

/**
 * Fetch only jobs for which the student is currently eligible
 */
export async function getEligibleCourseJobs(courseId: string): Promise<{
  success: boolean;
  courseId: string;
  courseTitle: string;
  studentProgressPercentage: number;
  isCourseCompleted: boolean;
  eligibleJobs: CourseJobData[];
}> {
  const res = await api.get(`/courses/${encodeURIComponent(courseId)}/eligible-jobs`);
  return res.data;
}

/**
 * Admin: Get all jobs for a specific course
 */
export async function getAdminCourseJobs(courseId: string): Promise<{
  success: boolean;
  courseId: string;
  courseTitle: string;
  courseSlug?: string;
  jobs: CourseJobData[];
}> {
  const res = await api.get(`/admin/courses/${encodeURIComponent(courseId)}/jobs`);
  return res.data;
}

/**
 * Admin: Get all course jobs across all courses (optionally filtered by courseId)
 */
export async function getAllAdminCourseJobs(courseId?: string): Promise<{
  success: boolean;
  count: number;
  jobs: CourseJobData[];
}> {
  const res = await api.get(`/admin/course-jobs${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`);
  return res.data;
}

/**
 * Admin: Create a new job for a course
 */
export async function createAdminCourseJob(
  courseId: string,
  data: Partial<CourseJobData>
): Promise<{ success: boolean; message: string; job: CourseJobData }> {
  const res = await api.post(`/admin/courses/${encodeURIComponent(courseId)}/jobs`, data);
  return res.data;
}

/**
 * Admin: Update an existing job
 */
export async function updateAdminCourseJob(
  courseId: string,
  jobId: string,
  data: Partial<CourseJobData>
): Promise<{ success: boolean; message: string; job: CourseJobData }> {
  const res = await api.put(`/admin/courses/${encodeURIComponent(courseId)}/jobs/${encodeURIComponent(jobId)}`, data);
  return res.data;
}

/**
 * Admin: Delete a job
 */
export async function deleteAdminCourseJob(
  courseId: string,
  jobId: string
): Promise<{ success: boolean; message: string }> {
  const res = await api.delete(`/admin/courses/${encodeURIComponent(courseId)}/jobs/${encodeURIComponent(jobId)}`);
  return res.data;
}

/**
 * Admin: Toggle active status of a job
 */
export async function toggleAdminCourseJob(
  courseId: string,
  jobId: string
): Promise<{ success: boolean; message: string; active: boolean; job: CourseJobData }> {
  const res = await api.patch(`/admin/courses/${encodeURIComponent(courseId)}/jobs/${encodeURIComponent(jobId)}/toggle`);
  return res.data;
}
