import axios from 'axios';
import { API_BASE_URL } from '../utils/apiBase';

const api = axios.create({
  baseURL: API_BASE_URL,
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

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const msg = error?.response?.data?.message || error?.message;
    console.error(
      `[API Error ${status || 'Network'}] ${error?.config?.method?.toUpperCase()} ${error?.config?.url}:`,
      msg,
      error?.response?.data
    );
    return Promise.reject(error);
  }
);

export type ActivityType = 'LESSON' | 'CHECK' | 'COMPLETION' | 'SURVEY';
export type LessonFormat = 'video' | 'pdf' | 'notes';
export type ActivityStatus = 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';

export interface ActivityCardDTO {
  id: string;
  _id: string;
  courseId: string;
  type: ActivityType;
  lessonFormat: LessonFormat;
  title: string;
  description: string;
  displayOrder: number;
  duration: string;
  durationSeconds: number;
  points: number;
  isRequired: boolean;
  isFreePreview: boolean;
  isLocked: boolean;
  lockReason: string;
  completed: boolean;
  status: ActivityStatus;
  completedAt: string | null;
  watchedSeconds: number;
  lastPositionSeconds: number;
  passPercentage?: number;
  questionsCount?: number;
  badgeTitle?: string;
  badgeClaimed?: boolean;
}

export interface CertificateSummaryDTO {
  id: string;
  certificateNumber: string;
  verificationCode: string;
  badgeTitle: string;
  completionDate: string;
}

export interface CourseOverviewDTO {
  id: string;
  _id: string;
  slug: string;
  title: string;
  description: string;
  shortDescription: string;
  thumbnail: string;
  category: string;
  level: string;
  duration: string;
  instructor: string;
  price: number;
  discountPrice: number;
  isFree: boolean;
  published?: boolean;
  isEnrolled: boolean;
  accessType: string | null;
  updatedAt: string;
  points: number;
  earnedPoints: number;
  progressPercentage: number;
  moduleCompleted?: boolean;
  completedActivitiesCount: number;
  totalActivitiesCount: number;
  completedRequiredCount: number;
  totalRequiredCount: number;
  allRequiredCompleted: boolean;
  badgeClaimed: boolean;
  certificate: CertificateSummaryDTO | null;
  learningPath: { id: string; slug: string; title: string } | null;
  activities: ActivityCardDTO[];
}

export interface LearningPathSummaryDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  managedBy: string;
  category: string;
  level: string;
  duration: string;
  imageUrl: string;
  totalCourses: number;
  totalModulesCount?: number;
  completedModulesCount?: number;
  totalActivities: number;
  completedActivities: number;
  totalPoints: number;
  published?: boolean;
  overallProgressPercentage: number;
  updatedAt: string;
}

export interface LearningPathDetailDTO extends LearningPathSummaryDTO {
  overview: string;
  price: number;
  isFree: boolean;
  published?: boolean;
  isEnrolled: boolean;
  earnedPoints: number;
  resumeCourseSlug: string | null;
  resumeActivityId: string | null;
  courses: CourseOverviewDTO[];
}

export interface QuizQuestionPublicDTO {
  id: string;
  questionText: string;
  options: string[];
  marks: number;
  order: number;
}

export interface SurveyQuestionDTO {
  id: string;
  type: 'rating' | 'choice' | 'text';
  prompt: string;
  options?: string[];
}

export interface TranscriptSegmentDTO {
  time: string;
  seconds: number;
  text: string;
}

export interface ActivityDetailDTO extends ActivityCardDTO {
  course: {
    id: string;
    slug: string;
    title: string;
    progressPercentage: number;
    points: number;
    earnedPoints: number;
    isEnrolled: boolean;
  };
  videoType?: 'youtube' | 'upload' | 'external' | string;
  videoUrl?: string;
  documentUrl?: string;
  documentContent?: string;
  transcript?: { id?: string; start: number; end?: number; startTime?: number; endTime?: number; text: string }[];
  transcripts?: TranscriptSegmentDTO[];
  transcriptStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  transcriptError?: string;
  transcriptUpdatedAt?: string | null;
  quiz?: {
    id: string;
    title: string;
    passPercentage: number;
    durationMinutes: number;
    questionsCount: number;
    questions: QuizQuestionPublicDTO[];
    latestAttempt: {
      score: number;
      totalPossibleMarks: number;
      percentage: number;
      passed: boolean;
      attemptNumber: number;
      completedAt: string;
    } | null;
  };
  badgeDescription?: string;
  allRequiredCompleted?: boolean;
  certificate?: CertificateSummaryDTO | null;
  surveyQuestions?: SurveyQuestionDTO[];
  existingResponse?: {
    rating: number;
    helpfulAspects?: string;
    comment?: string;
    answers?: Record<string, any>;
    createdAt?: string;
  } | null;
}

export interface StudioQuizQuestionPayload {
  id?: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

export interface StudioActivityDTO {
  id: string;
  _id?: string;
  courseId: string;
  type: ActivityType;
  lessonFormat?: LessonFormat;
  title: string;
  description?: string;
  displayOrder: number;
  duration?: string;
  durationSeconds?: number;
  points: number;
  isRequired: boolean;
  isFreePreview?: boolean;
  published?: boolean;
  videoType?: string;
  videoUrl?: string;
  documentUrl?: string;
  documentContent?: string;
  transcript?: { id?: string; start: number; end?: number; startTime?: number; endTime?: number; text: string }[];
  transcripts?: TranscriptSegmentDTO[];
  transcriptStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  transcriptError?: string;
  transcriptUpdatedAt?: string | null;
  passPercentage?: number;
  quizQuestions?: StudioQuizQuestionPayload[];
  badgeTitle?: string;
  badgeDescription?: string;
  badgeImageUrl?: string;
  surveyQuestions?: SurveyQuestionDTO[];
}

export const LEARNING_UPDATED_EVENT = 'ingage:learning-updated';
export const USAGE_UPDATED_EVENT = 'ingage:usage-updated';

export function notifyLearningUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LEARNING_UPDATED_EVENT));
  }
}

export function notifyUsageUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(USAGE_UPDATED_EVENT));
  }
}

// =========================================================================
// LEVEL 1: LEARNING PATHS
// =========================================================================

export async function getLearningPaths(): Promise<LearningPathSummaryDTO[]> {
  const res = await api.get('/learning-paths');
  return res.data?.learningPaths || [];
}

export async function getLearningPathBySlugOrId(slugOrId: string): Promise<LearningPathDetailDTO> {
  const res = await api.get(`/learning-paths/${encodeURIComponent(slugOrId)}`);
  return res.data?.learningPath;
}

// =========================================================================
// LEVEL 2: COURSE OVERVIEW & ACTIVITIES
// =========================================================================

export async function getCourseOverview(
  courseIdOrSlug: string,
  pathSlug?: string
): Promise<CourseOverviewDTO> {
  const params = pathSlug ? { pathSlug } : undefined;
  const res = await api.get(`/courses/${encodeURIComponent(courseIdOrSlug)}/overview`, { params });
  return res.data?.course;
}

// =========================================================================
// LEVEL 3: ACTIVITY PLAYER ACTIONS
// =========================================================================

export async function getActivityById(activityId: string): Promise<{
  activity: ActivityDetailDTO;
  courseActivities: ActivityCardDTO[];
}> {
  const res = await api.get(`/activities/${encodeURIComponent(activityId)}`);
  return {
    activity: res.data?.activity,
    courseActivities: res.data?.courseActivities || [],
  };
}

export async function saveLessonActivityProgress(
  activityId: string,
  payload: {
    watchedSeconds?: number;
    lastPositionSeconds?: number;
    durationSeconds?: number;
    completed?: boolean;
  }
) {
  const res = await api.post(`/activities/${encodeURIComponent(activityId)}/progress`, payload);
  if (payload.completed) notifyLearningUpdated();
  return res.data;
}

export async function submitCheckQuiz(
  activityId: string,
  answers: Array<{ questionId: string; selectedOptionIndex: number }>
) {
  const res = await api.post(`/activities/${encodeURIComponent(activityId)}/check-submit`, {
    answers,
  });
  notifyLearningUpdated();
  return res.data as {
    success: boolean;
    passed: boolean;
    score: number;
    totalPossibleMarks: number;
    correctCount: number;
    totalQuestions: number;
    percentage: number;
    passPercentage: number;
    attemptNumber: number;
    evaluatedAnswers: Array<{
      questionId: string;
      selectedOptionIndex: number;
      correctOptionIndex: number;
      isCorrect: boolean;
      explanation: string;
    }>;
    progressPercentage: number;
    completedCount: number;
    totalCount: number;
    awardedXp: number;
    isFirstCompletion?: boolean;
    message: string;
    celebration?: any;
  };
}

export async function claimCompletionBadge(activityId: string) {
  const res = await api.post(`/activities/${encodeURIComponent(activityId)}/claim-badge`);
  notifyLearningUpdated();
  return res.data as {
    success: boolean;
    message: string;
    badgeClaimed: boolean;
    certificate: CertificateSummaryDTO & {
      courseTitle?: string;
      studentName?: string;
    };
    progressPercentage: number;
    completedCount: number;
    totalCount: number;
    awardedXp: number;
  };
}

export async function submitSurveyResponse(
  activityId: string,
  payload: {
    rating: number;
    helpfulAspects?: string;
    comment?: string;
    answers?: Record<string, any>;
  }
) {
  const res = await api.post(`/activities/${encodeURIComponent(activityId)}/survey`, payload);
  notifyLearningUpdated();
  return res.data;
}

// =========================================================================
// ADMIN & INSTRUCTOR STUDIO
// =========================================================================

export async function getStudioPaths() {
  const res = await api.get('/studio/paths');
  return res.data?.paths || [];
}

export async function createStudioPath(payload: {
  title: string;
  description: string;
  coverImage?: string;
  managedBy?: string;
  level?: string;
  category?: string;
  duration?: string;
  price?: number;
  objectives?: string[];
  courseIds?: string[];
  published?: boolean;
}) {
  const res = await api.post('/studio/paths', payload);
  notifyLearningUpdated();
  return res.data;
}

export async function updateStudioPath(
  pathId: string,
  payload: Partial<{
    title: string;
    description: string;
    coverImage?: string;
    managedBy?: string;
    level?: string;
    category?: string;
    duration?: string;
    price?: number;
    objectives?: string[];
    courseIds?: string[];
    published?: boolean;
  }>
) {
  const res = await api.put(`/studio/paths/${encodeURIComponent(pathId)}`, payload);
  notifyLearningUpdated();
  return res.data;
}

export async function deleteStudioPath(pathId: string) {
  const res = await api.delete(`/studio/paths/${encodeURIComponent(pathId)}`);
  notifyLearningUpdated();
  return res.data;
}

export async function togglePathPublish(pathId: string, published?: boolean) {
  const res = await api.patch(`/studio/paths/${encodeURIComponent(pathId)}/publish`, { published });
  notifyLearningUpdated();
  return res.data;
}

export async function assignCourseToPath(pathId: string, courseId: string) {
  const res = await api.post(`/studio/paths/${encodeURIComponent(pathId)}/courses`, { courseId });
  notifyLearningUpdated();
  return res.data;
}

export async function removeCourseFromPath(pathId: string, courseId: string) {
  const res = await api.delete(
    `/studio/paths/${encodeURIComponent(pathId)}/courses/${encodeURIComponent(courseId)}`
  );
  notifyLearningUpdated();
  return res.data;
}

export async function reorderPathCourses(pathId: string, courseIds: string[]) {
  const res = await api.put(`/studio/paths/${encodeURIComponent(pathId)}/courses/reorder`, {
    courseIds,
  });
  notifyLearningUpdated();
  return res.data;
}

export async function getStudioCourses() {
  const res = await api.get('/studio/courses');
  return res.data?.courses || [];
}

export async function createStudioCourse(payload: {
  title: string;
  description: string;
  thumbnail?: string;
  duration?: string;
  level?: string;
  points?: number;
  category?: string;
  instructorName?: string;
  price?: number;
  isFree?: boolean;
  published?: boolean;
  objectives?: string[];
  pathId?: string;
}) {
  const res = await api.post('/studio/courses', payload);
  notifyLearningUpdated();
  return res.data;
}

export async function updateStudioCourse(
  courseId: string,
  payload: Partial<{
    title: string;
    description: string;
    thumbnail?: string;
    duration?: string;
    level?: string;
    points?: number;
    category?: string;
    instructorName?: string;
    price?: number;
    isFree?: boolean;
    published?: boolean;
    objectives?: string[];
  }>
) {
  const res = await api.put(`/studio/courses/${encodeURIComponent(courseId)}`, payload);
  notifyLearningUpdated();
  return res.data;
}

export async function deleteStudioCourse(courseId: string) {
  const res = await api.delete(`/studio/courses/${encodeURIComponent(courseId)}`);
  notifyLearningUpdated();
  return res.data;
}

export async function toggleCoursePublish(courseId: string, published?: boolean) {
  const res = await api.patch(`/studio/courses/${encodeURIComponent(courseId)}/publish`, { published });
  notifyLearningUpdated();
  return res.data;
}

export async function getStudioCourseActivities(courseId: string): Promise<{
  course: {
    id: string;
    slug: string;
    title: string;
    description: string;
    duration: string;
    level: string;
    points: number;
    updatedAt: string;
  };
  activities: StudioActivityDTO[];
}> {
  const res = await api.get(`/studio/courses/${encodeURIComponent(courseId)}/activities`);
  return {
    course: res.data?.course,
    activities: res.data?.activities || [],
  };
}

export async function createStudioActivity(
  courseId: string,
  payload: Partial<StudioActivityDTO> & { type: ActivityType; title: string }
) {
  const res = await api.post(`/studio/courses/${encodeURIComponent(courseId)}/activities`, payload);
  notifyLearningUpdated();
  return res.data;
}

export async function updateStudioActivity(activityId: string, payload: Partial<StudioActivityDTO>) {
  const res = await api.put(`/studio/activities/${encodeURIComponent(activityId)}`, payload);
  notifyLearningUpdated();
  return res.data;
}

export async function deleteStudioActivity(activityId: string) {
  const res = await api.delete(`/studio/activities/${encodeURIComponent(activityId)}`);
  notifyLearningUpdated();
  return res.data;
}

export async function reorderStudioActivities(courseId: string, activityIds: string[]) {
  const res = await api.put(
    `/studio/courses/${encodeURIComponent(courseId)}/activities/reorder`,
    { activityIds }
  );
  notifyLearningUpdated();
  return res.data;
}

export async function toggleActivityPublish(activityId: string, published?: boolean) {
  const res = await api.patch(`/studio/activities/${encodeURIComponent(activityId)}/publish`, {
    published,
  });
  notifyLearningUpdated();
  return res.data;
}

export async function getCourseSurveys(courseId: string) {
  const res = await api.get(`/studio/courses/${encodeURIComponent(courseId)}/surveys`);
  return res.data as {
    success: boolean;
    totalResponses: number;
    averageRating: number;
    responses: Array<{
      id: string;
      userName: string;
      userEmail: string;
      rating: number;
      helpfulAspects: string;
      comment: string;
      answers: Record<string, any>;
      createdAt: string;
    }>;
  };
}

export async function grantAdminCourseAccess(payload: {
  userId: string;
  courseId: string;
  accessType?: 'ADMIN_GRANTED' | 'FREE' | 'PAID';
  notes?: string;
}) {
  const res = await api.post('/admin/course-enrollments/grant', payload);
  notifyLearningUpdated();
  return res.data;
}

export async function revokeAdminCourseAccess(payload: {
  userId: string;
  courseId: string;
  reason?: string;
}) {
  const res = await api.post('/admin/course-enrollments/revoke', payload);
  notifyLearningUpdated();
  return res.data;
}

export interface StudentDashboardStatsDTO {
  user: {
    name: string;
    avatar?: string;
    education?: string;
    department?: string;
    xp: number;
    level: number;
    learningHours: number;
    currentStreak: number;
    achievementsCount: number;
  };
  levelProgress: {
    overallProgressPercentage: number;
    completedLessons: number;
    remainingLessons: number;
    totalLessons: number;
  };
  homework: Array<{
    id: string;
    title: string;
    status: string;
    statusColor: 'pink' | 'blue' | 'green' | 'red' | 'purple';
    icon: string;
    deadline?: string;
  }>;
  weeklyStats: Array<{
    day: string;
    date?: string;
    minutes: number;
    isSelected?: boolean;
  }>;
  weeklyStatsByRange?: {
    'this-week': Array<{ day: string; date?: string; minutes: number; isSelected?: boolean }>;
    'last-week': Array<{ day: string; date?: string; minutes: number; isSelected?: boolean }>;
    'this-month': Array<{ day: string; date?: string; minutes: number; isSelected?: boolean }>;
  };
  recentActivities: Array<{
    id: string;
    type: string;
    iconColor: string;
    text: string;
    timestamp: string;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    unlocked: boolean;
    badgeName: string;
    icon: string;
  }>;
  continueLearning: {
    courseId?: string;
    courseTitle?: string;
    courseSlug?: string;
    activityId?: string;
  } | null;
}

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function getStudentDashboardStats(): Promise<StudentDashboardStatsDTO> {
  const res = await api.get('/student-dashboard-stats', {
    params: { localDate: getLocalDateKey() },
  });
  return res.data?.data || res.data;
}

export async function recordUsageHeartbeat(payload: {
  seconds: number;
  path?: string;
}): Promise<{
  success: boolean;
  todayMinutes: number;
  learningHours: number;
  currentStreak: number;
  xp: number;
  level: number;
} | null> {
  try {
    const res = await api.post('/usage/heartbeat', {
      seconds: Math.max(5, Math.min(300, Math.round(payload.seconds))),
      path: payload.path,
      localDate: getLocalDateKey(),
    });
    notifyUsageUpdated();
    return res.data;
  } catch {
    return null;
  }
}
