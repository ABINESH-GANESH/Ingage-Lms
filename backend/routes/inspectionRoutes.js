const express = require('express');
const router = express.Router();
const {
  getInspectionStats,
  getTasks,
  createTask,
  updateTaskStatus,
  getReports,
  createReport,
  respondToReport,
  getInspectionCourses,
  getInspectionStudents,
  getInspectionInstructors,
  getInspectionAssignments,
  getInspectors,
  createInspector,
} = require('../controllers/inspectionController');
const { protect, authorize } = require('../middleware/auth');

// Inspector & Admin shared endpoints
router.get('/stats', protect, authorize('admin', 'inspector'), getInspectionStats);
router.get('/tasks', protect, authorize('admin', 'inspector'), getTasks);
router.put('/tasks/:id/status', protect, authorize('admin', 'inspector'), updateTaskStatus);
router.get('/reports', protect, authorize('admin', 'inspector'), getReports);
router.get('/courses', protect, authorize('admin', 'inspector'), getInspectionCourses);
router.get('/students', protect, authorize('admin', 'inspector'), getInspectionStudents);
router.get('/instructors', protect, authorize('admin', 'inspector'), getInspectionInstructors);
router.get('/assignments', protect, authorize('admin', 'inspector'), getInspectionAssignments);

// Inspector-specific report submission
router.post('/reports', protect, authorize('inspector'), createReport);

// Admin-specific inspection operations
router.post('/tasks', protect, authorize('admin'), createTask);
router.put('/reports/:id/respond', protect, authorize('admin'), respondToReport);
router.get('/inspectors', protect, authorize('admin'), getInspectors);
router.post('/inspectors', protect, authorize('admin'), createInspector);

module.exports = router;

