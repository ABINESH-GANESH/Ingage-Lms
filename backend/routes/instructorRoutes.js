const express = require('express');
const router = express.Router();
const {
  getInstructorStats,
  getInstructorCourses,
  getInstructorStudents,
  getPendingSubmissions,
  getInstructorEarnings,
} = require('../controllers/instructorController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('instructor', 'admin'));

router.get('/stats', getInstructorStats);
router.get('/courses', getInstructorCourses);
router.get('/students', getInstructorStudents);
router.get('/submissions/pending', getPendingSubmissions);
router.get('/earnings', getInstructorEarnings);

module.exports = router;

