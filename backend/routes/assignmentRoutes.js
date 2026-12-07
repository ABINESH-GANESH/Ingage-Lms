const express = require('express');
const router = express.Router();
const {
  getCourseAssignments,
  submitAssignment,
  gradeSubmission,
  createAssignment,
} = require('../controllers/assignmentController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/course/:courseId', protect, getCourseAssignments);
router.post(
  '/:id/submit',
  protect,
  upload.single('submission'),
  submitAssignment
);
router.put(
  '/submissions/:id/grade',
  protect,
  authorize('instructor', 'admin'),
  gradeSubmission
);
router.post(
  '/',
  protect,
  authorize('instructor', 'admin'),
  createAssignment
);

module.exports = router;

