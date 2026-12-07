import axios from 'axios';

const inspectionClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

inspectionClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ingage_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface InspectionStats {
  assignedCourses: number;
  coursesInspected: number;
  pendingInspections: number;
  reportsSubmitted: number;
  activeInstructorsMonitored: number;
  studentsMonitored: number;
  issuesIdentified: number;
  resolvedIssues: number;
  totalInspectors?: number;
  totalCourses?: number;
  publishedCourses?: number;
}

export interface GradeBreakdownItem {
  providerType: string;
  exceptional: number;
  strongStandard: number;
  expectedStandard: number;
  needsAttention: number;
  urgentImprovement: number;
  total: number;
}

export interface InspectionTaskItem {
  id: string;
  _id?: string;
  title: string;
  description: string;
  assignedInspectorId: string;
  assignedInspectorName?: string;
  assignedCourseId?: string;
  assignedCourseTitle?: string;
  assignedInstructorName?: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Pending' | 'In Progress' | 'Completed';
  createdBy?: string;
  createdAt: string;
}

export interface ChecklistResult {
  item: string;
  status: 'Pass' | 'Needs Improvement' | 'Not Applicable';
  comment?: string;
}

export interface InspectionReportItem {
  id: string;
  _id?: string;
  reportTitle: string;
  reportCategory: string;
  courseId?: string;
  courseTitle?: string;
  instructorName?: string;
  inspectorId: string;
  inspectorName: string;
  description: string;
  checklistResults: ChecklistResult[];
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Action Required' | 'Resolved' | 'Rejected';
  adminResponse?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InspectionCourseItem {
  id: string;
  title: string;
  thumbnail?: string;
  instructorName: string;
  category: string;
  description: string;
  totalModules: number;
  totalLessons: number;
  status: string;
  lastUpdated: string;
  enrolledCount: number;
}

export interface InspectionStudentItem {
  id: string;
  name: string;
  email: string;
  enrolledCoursesCount: number;
  averageProgress: number;
  currentStreak: number;
  xp: number;
  lastActiveDate: string;
  isActive: boolean;
  isAtRisk: boolean;
}

export interface InspectionInstructorItem {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  totalCourses: number;
  publishedCourses: number;
  pendingAssignments: number;
  lastActiveDate: string;
  status: string;
}

export interface InspectionAssignmentItem {
  id: string;
  title: string;
  courseTitle: string;
  dueDate?: string;
  totalSubmissions: number;
  evaluatedSubmissions: number;
  pendingEvaluations: number;
  overdueEvaluations: number;
}

// 1. Get Inspection Stats
export async function getInspectionStats(): Promise<{
  success: boolean;
  stats: InspectionStats;
  gradeBreakdown: GradeBreakdownItem[];
  recentReports: InspectionReportItem[];
  recentTasks: InspectionTaskItem[];
}> {
  const res = await inspectionClient.get('/inspections/stats');
  return res.data;
}

// 2. Get Tasks
export async function getInspectionTasks(): Promise<{
  success: boolean;
  tasks: InspectionTaskItem[];
}> {
  const res = await inspectionClient.get('/inspections/tasks');
  return res.data;
}

// 3. Update Task Status
export async function updateTaskStatus(
  taskId: string,
  status: 'Pending' | 'In Progress' | 'Completed'
): Promise<{ success: boolean; task: InspectionTaskItem }> {
  const res = await inspectionClient.put(`/inspections/tasks/${taskId}/status`, { status });
  return res.data;
}

// 4. Create Task (Admin only)
export async function createInspectionTask(payload: {
  title: string;
  description: string;
  assignedInspectorId: string;
  assignedCourseId?: string;
  dueDate?: string;
  priority?: string;
}): Promise<{ success: boolean; task: InspectionTaskItem }> {
  const res = await inspectionClient.post('/inspections/tasks', payload);
  return res.data;
}

// 5. Get Reports
export async function getInspectionReports(): Promise<{
  success: boolean;
  reports: InspectionReportItem[];
}> {
  const res = await inspectionClient.get('/inspections/reports');
  return res.data;
}

// 6. Create Report (Inspector only)
export async function createInspectionReport(payload: {
  reportTitle: string;
  reportCategory: string;
  courseId?: string;
  courseTitle?: string;
  instructorName?: string;
  description: string;
  checklistResults: ChecklistResult[];
  priority: string;
}): Promise<{ success: boolean; report: InspectionReportItem }> {
  const res = await inspectionClient.post('/inspections/reports', payload);
  return res.data;
}

// 7. Respond to Report (Admin only)
export async function respondInspectionReport(
  reportId: string,
  payload: { adminResponse?: string; status?: string }
): Promise<{ success: boolean; report: InspectionReportItem }> {
  const res = await inspectionClient.put(`/inspections/reports/${reportId}/respond`, payload);
  return res.data;
}

// 8. Get Inspection Courses
export async function getInspectionCourses(): Promise<{
  success: boolean;
  courses: InspectionCourseItem[];
}> {
  const res = await inspectionClient.get('/inspections/courses');
  return res.data;
}

// 9. Get Inspection Students
export async function getInspectionStudents(): Promise<{
  success: boolean;
  students: InspectionStudentItem[];
}> {
  const res = await inspectionClient.get('/inspections/students');
  return res.data;
}

// 10. Get Inspection Instructors
export async function getInspectionInstructors(): Promise<{
  success: boolean;
  instructors: InspectionInstructorItem[];
}> {
  const res = await inspectionClient.get('/inspections/instructors');
  return res.data;
}

// 11. Get Inspection Assignments
export async function getInspectionAssignments(): Promise<{
  success: boolean;
  assignments: InspectionAssignmentItem[];
}> {
  const res = await inspectionClient.get('/inspections/assignments');
  return res.data;
}

// 12. Get Inspectors (Admin only)
export async function getInspectorsList(): Promise<{
  success: boolean;
  inspectors: Array<{ _id: string; id: string; name: string; email: string; username: string; isActive: boolean }>;
}> {
  const res = await inspectionClient.get('/inspections/inspectors');
  return res.data;
}

