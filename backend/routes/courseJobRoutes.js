const express = require('express');
const router = express.Router();
const {
  getCourseJobs,
  getEligibleCourseJobs,
  getAdminCourseJobs,
  getAllAdminCourseJobs,
  createCourseJob,
  updateCourseJob,
  deleteCourseJob,
  toggleCourseJobActive,
} = require('../controllers/courseJobController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

// Public / Student endpoints
router.get('/courses/:courseId/jobs', optionalAuth, getCourseJobs);
router.get('/courses/:courseId/eligible-jobs', optionalAuth, getEligibleCourseJobs);

// Admin endpoints
router.get('/admin/courses/:courseId/jobs', protect, authorize('admin', 'super_admin', 'instructor'), getAdminCourseJobs);
router.post('/admin/courses/:courseId/jobs', protect, authorize('admin', 'super_admin', 'instructor'), createCourseJob);
router.put('/admin/courses/:courseId/jobs/:jobId', protect, authorize('admin', 'super_admin', 'instructor'), updateCourseJob);
router.delete('/admin/courses/:courseId/jobs/:jobId', protect, authorize('admin', 'super_admin', 'instructor'), deleteCourseJob);
router.patch('/admin/courses/:courseId/jobs/:jobId/toggle', protect, authorize('admin', 'super_admin', 'instructor'), toggleCourseJobActive);
router.get('/admin/course-jobs', protect, authorize('admin', 'super_admin', 'instructor'), getAllAdminCourseJobs);

module.exports = router;
