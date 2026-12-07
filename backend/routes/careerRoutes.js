const express = require('express');
const router = express.Router();
const {
  getJobRoles,
  getCareers,
  searchCareers,
  getCareerCategories,
  getCareerBySlugOrId,
  getCareerStats,
  getCareerAccess,
  claimCareerCertificate,
  getMyCareerEnrollments,
  getAdminCareers,
  createAdminCareer,
  updateAdminCareer,
  deleteAdminCareer,
  getCareerHeroSection,
  updateCareerHeroSection,
} = require('../controllers/careerController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

// Public & student career endpoints
router.get('/hero', getCareerHeroSection);
router.get('/', getCareers);
router.get('/search', searchCareers);
router.get('/categories', getCareerCategories);
router.get('/job-roles', getJobRoles);
router.get('/my-enrollments', protect, getMyCareerEnrollments);
router.get('/slug/:slug', getCareerBySlugOrId);
router.get('/:id/stats', getCareerStats);
router.get('/:slugOrId/access', optionalAuth, getCareerAccess);
router.post('/:careerId/claim-certificate', protect, claimCareerCertificate);
router.get('/:id', getCareerBySlugOrId);

// Admin career endpoints
router.get('/admin/hero', protect, authorize('admin'), getCareerHeroSection);
router.put('/admin/hero', protect, authorize('admin'), updateCareerHeroSection);
router.put('/hero', protect, authorize('admin'), updateCareerHeroSection);
router.get('/admin/all', protect, authorize('admin'), getAdminCareers);
router.post('/admin', protect, authorize('admin'), createAdminCareer);
router.put('/admin/:id', protect, authorize('admin'), updateAdminCareer);
router.delete('/admin/:id', protect, authorize('admin'), deleteAdminCareer);

module.exports = router;
