const express = require('express');
const router = express.Router();
const {
  enrollCourse,
  getMyEnrolledCourses,
  checkEnrollment,
} = require('../controllers/enrollmentController');
const { protect } = require('../middleware/auth');

router.post('/', protect, enrollCourse);
router.get('/my-courses', protect, getMyEnrolledCourses);
router.get('/my-enrollments', protect, getMyEnrolledCourses);
router.get('/check/:courseId', protect, checkEnrollment);
router.get('/', protect, getMyEnrolledCourses);

module.exports = router;
