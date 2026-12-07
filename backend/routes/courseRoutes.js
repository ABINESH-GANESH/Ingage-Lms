const express = require('express');
const router = express.Router();
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getCategories,
  getCourseAccess,
  getCourseContent,
} = require('../controllers/courseController');
const { getCourseJobs, getEligibleCourseJobs } = require('../controllers/courseJobController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

router.get('/categories', getCategories);
router.get('/', getCourses);
router.get('/search', getCourses);
router.get('/:courseId/jobs', optionalAuth, getCourseJobs);
router.get('/:courseId/eligible-jobs', optionalAuth, getEligibleCourseJobs);
router.get('/:id/access', optionalAuth, getCourseAccess);
router.get('/:id/content', optionalAuth, getCourseContent);
router.get('/:id', getCourseById);

router.post('/', protect, authorize('instructor', 'admin'), createCourse);
router.put('/:id', protect, authorize('instructor', 'admin'), updateCourse);
router.delete('/:id', protect, authorize('instructor', 'admin'), deleteCourse);

module.exports = router;
