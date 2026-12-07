const express = require('express');
const router = express.Router();
const {
  getCredentialCourses,
  getCredentialCategories,
  getFeaturedCredentialCourses,
  searchCredentialCourses,
  getCredentialCoursesByCareer,
  getCredentialCourseBySlug,
  enrollCredentialCourse,
  updateCredentialProgress,
  getMyCredentials,
} = require('../controllers/credentialController');
const { protect } = require('../middleware/auth');

router.get('/', getCredentialCourses);
router.get('/categories', getCredentialCategories);
router.get('/featured', getFeaturedCredentialCourses);
router.get('/search', searchCredentialCourses);
router.get('/career/:careerSlug', getCredentialCoursesByCareer);
router.get('/:slug', getCredentialCourseBySlug);
router.post('/:slug/enroll', protect, enrollCredentialCourse);
router.post('/:slug/progress', protect, updateCredentialProgress);

module.exports = router;

