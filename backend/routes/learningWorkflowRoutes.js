const express = require('express');
const router = express.Router();
const {
  getLearningPaths,
  getLearningPathBySlugOrId,
  getCourseOverview,
  getActivityById,
  saveLessonActivityProgress,
  submitCheckQuiz,
  claimCompletionBadge,
  submitSurveyResponse,
  getStudioPaths,
  createStudioPath,
  updateStudioPath,
  deleteStudioPath,
  togglePathPublish,
  assignCourseToPath,
  removeCourseFromPath,
  reorderPathCourses,
  getStudioCourses,
  createStudioCourse,
  updateStudioCourse,
  deleteStudioCourse,
  toggleCoursePublish,
  getStudioCourseActivities,
  createStudioActivity,
  updateStudioActivity,
  deleteStudioActivity,
  reorderStudioActivities,
  toggleActivityPublish,
  getCourseSurveys,
  grantCourseAccess,
  revokeCourseAccess,
  getStudentDashboardStats,
  recordUsageHeartbeat,
} = require('../controllers/learningWorkflowController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

// Student Dashboard Statistics & Automatic Usage Tracking
router.get('/student-dashboard-stats', protect, getStudentDashboardStats);
router.post('/usage/heartbeat', protect, recordUsageHeartbeat);
router.post('/learning-activity/heartbeat', protect, recordUsageHeartbeat);

// Level 1: Learning Paths (Student & Public)
router.get('/learning-paths', optionalAuth, getLearningPaths);
router.get('/learning-paths/:slugOrId', optionalAuth, getLearningPathBySlugOrId);

// Level 2: Course Overview & Activity Cards
router.get('/courses/:courseId/overview', optionalAuth, getCourseOverview);

// Level 3: Activities (Lesson, Check Quiz, Completion Badge Claim, Survey)
router.get('/activities/:activityId', optionalAuth, getActivityById);
router.post('/activities/:activityId/progress', protect, saveLessonActivityProgress);
router.post('/activities/:activityId/check-submit', protect, submitCheckQuiz);
router.post('/activities/:activityId/claim-badge', protect, claimCompletionBadge);
router.post('/activities/:activityId/survey', protect, submitSurveyResponse);

// Admin & Instructor Studio: Learning Path Management
router.get('/studio/paths', protect, authorize('admin', 'instructor'), getStudioPaths);
router.post('/studio/paths', protect, authorize('admin'), createStudioPath);
router.put('/studio/paths/:pathId', protect, authorize('admin'), updateStudioPath);
router.delete('/studio/paths/:pathId', protect, authorize('admin'), deleteStudioPath);
router.patch('/studio/paths/:pathId/publish', protect, authorize('admin'), togglePathPublish);
router.post('/studio/paths/:pathId/courses', protect, authorize('admin'), assignCourseToPath);
router.delete('/studio/paths/:pathId/courses/:courseId', protect, authorize('admin'), removeCourseFromPath);
router.put('/studio/paths/:pathId/courses/reorder', protect, authorize('admin'), reorderPathCourses);

// Admin & Instructor Studio: Course Management
router.get('/studio/courses', protect, authorize('admin', 'instructor'), getStudioCourses);
router.post('/studio/courses', protect, authorize('admin', 'instructor'), createStudioCourse);
router.put('/studio/courses/:courseId', protect, authorize('admin', 'instructor'), updateStudioCourse);
router.delete('/studio/courses/:courseId', protect, authorize('admin'), deleteStudioCourse);
router.patch('/studio/courses/:courseId/publish', protect, authorize('admin', 'instructor'), toggleCoursePublish);

// Admin & Instructor Studio: Activity Builder (Lesson, Check, Completion, Survey)
router.get('/studio/courses/:courseId/activities', protect, authorize('admin', 'instructor'), getStudioCourseActivities);
router.post('/studio/courses/:courseId/activities', protect, authorize('admin', 'instructor'), createStudioActivity);
router.put('/studio/courses/:courseId/activities/reorder', protect, authorize('admin', 'instructor'), reorderStudioActivities);
router.get('/studio/courses/:courseId/surveys', protect, authorize('admin', 'instructor'), getCourseSurveys);

router.put('/studio/activities/:activityId', protect, authorize('admin', 'instructor'), updateStudioActivity);
router.delete('/studio/activities/:activityId', protect, authorize('admin', 'instructor'), deleteStudioActivity);
router.patch('/studio/activities/:activityId/publish', protect, authorize('admin', 'instructor'), toggleActivityPublish);

// Admin Enrollment Grant / Revoke (Preserved for AdminCourseProgressPage)
router.post('/admin/course-enrollments/grant', protect, authorize('admin'), grantCourseAccess);
router.post('/admin/course-enrollments/revoke', protect, authorize('admin'), revokeCourseAccess);

module.exports = router;
