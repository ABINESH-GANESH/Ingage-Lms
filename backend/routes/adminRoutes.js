const express = require('express');
const router = express.Router();
const {
  getAnalytics,
  getUsers,
  getAdminUserStats,
  getAdminUserDetails,
  updateUser,
  updateAdminUserStatus,
  updateAdminUserRole,
  deleteAdminUser,
  getAllCourses,
  getAdminCourseById,
  createAdminCourse,
  updateAdminCourse,
  deleteAdminCourse,
  publishAdminCourse,
  unpublishAdminCourse,
  archiveAdminCourse,
  approveCourse,
  getCourseAnalytics,
  getCourseStudents,
  getAllPayments,
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  toggleAdminCategoryStatus,
  getAdminProgress,
  getAdminCredentialCourses,
  createAdminCredentialCourse,
  updateAdminCredentialCourse,
  deleteAdminCredentialCourse,
  publishAdminCredentialCourse,
  getAdminOrders,
  getAdminDiscounts,
  getDiscountAnalytics,
  createAdminDiscount,
  updateAdminDiscount,
  toggleAdminDiscountStatus,
  deleteAdminDiscount,
  getAdminCareers,
  createAdminCareer,
  updateAdminCareer,
  deleteAdminCareer,
  toggleCareerPublish,
  toggleCareerStatus,
  assignCourseToCareer,
  removeCourseFromCareer,
  getAdminOpportunities,
  createAdminOpportunity,
  updateAdminOpportunity,
  toggleOpportunityPublish,
  toggleOpportunityStatus,
  deleteAdminOpportunity,
  getAdminProjects,
  getAdminProjectById,
  getAdminProjectStats,
  createAdminProject,
  updateAdminProject,
  toggleProjectPublish,
  toggleProjectStatus,
  deleteAdminProject,
  getAdminCertificates,
  downloadAdminCertificate,
  getAdminActivityLogs,
  getRecentActivity,
  getLatestCourses,
  getAdminSettings,
  updateAdminSettings,
  updateAdminGeneralSettings,
  updateAdminPassword,
  sendAdminTestEmail,
  getAdminSystemInfo,
  getSocialProof,
  updateSocialProof,
  getMissionSection,
  updateMissionSection,
  getDomainFlowConfig,
  updateDomainFlowConfig,
} = require('../controllers/adminController');
const { getCareerHeroSection, updateCareerHeroSection } = require('../controllers/careerController');
const {
  getAdminCourseJobs,
  getAllAdminCourseJobs,
  createCourseJob,
  updateCourseJob,
  deleteCourseJob,
  toggleCourseJobActive,
} = require('../controllers/courseJobController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

// Analytics & Dashboard
router.get('/analytics', getAnalytics);
router.get('/dashboard', getAnalytics);
router.get('/recent-activity', getRecentActivity);
router.get('/latest-courses', getLatestCourses);

// User Management
router.get('/users/stats', getAdminUserStats);
router.get('/users', getUsers);
router.get('/users/:id', getAdminUserDetails);
router.put('/users/:id', updateUser);
router.put('/users/:id/status', updateAdminUserStatus);
router.put('/users/:id/role', updateAdminUserRole);
router.delete('/users/:id', deleteAdminUser);

// Courses CRUD & Management
router.get('/courses', getAllCourses);
router.post('/courses', createAdminCourse);
router.put('/courses', (req, res, next) => {
  const id = req.body?.id || req.body?._id || req.body?.slug;
  if (id) {
    req.params.id = id;
    return updateAdminCourse(req, res, next);
  }
  return createAdminCourse(req, res, next);
});
router.get('/courses/:id', getAdminCourseById);
router.put('/courses/:id', updateAdminCourse);
router.delete('/courses/:id', deleteAdminCourse);
router.post('/courses/:id/publish', publishAdminCourse);
router.post('/courses/:id/unpublish', unpublishAdminCourse);
router.post('/courses/:id/archive', archiveAdminCourse);
router.put('/courses/:id/approve', approveCourse);
router.get('/courses/:courseId/analytics', getCourseAnalytics);
router.get('/courses/:courseId/students', getCourseStudents);

// Course-Specific Job Opportunities & Eligibility Milestones
router.get('/courses/:courseId/jobs', getAdminCourseJobs);
router.post('/courses/:courseId/jobs', createCourseJob);
router.put('/courses/:courseId/jobs/:jobId', updateCourseJob);
router.delete('/courses/:courseId/jobs/:jobId', deleteCourseJob);
router.patch('/courses/:courseId/jobs/:jobId/toggle', toggleCourseJobActive);
router.get('/course-jobs', getAllAdminCourseJobs);

// Payments & Orders
router.get('/payments', getAllPayments);
router.get('/orders', getAdminOrders);

// Categories
router.get('/categories', getAdminCategories);
router.post('/categories', createAdminCategory);
router.put('/categories/:id', updateAdminCategory);
router.patch('/categories/:id/status', toggleAdminCategoryStatus);
router.put('/categories/:id/status', toggleAdminCategoryStatus);
router.delete('/categories/:id', deleteAdminCategory);

// Progress & Enrollments
router.get('/progress', getAdminProgress);
router.get('/enrollments', getAdminProgress);

// Credential Edge Courses
router.get('/credential-courses', getAdminCredentialCourses);
router.post('/credential-courses', createAdminCredentialCourse);
router.put('/credential-courses/:id', updateAdminCredentialCourse);
router.delete('/credential-courses/:id', deleteAdminCredentialCourse);
router.patch('/credential-courses/:id/publish', publishAdminCredentialCourse);

// Discounts / Coupons
router.get('/discounts/analytics', getDiscountAnalytics);
router.get('/discounts', getAdminDiscounts);
router.post('/discounts', createAdminDiscount);
router.put('/discounts/:id', updateAdminDiscount);
router.put('/discounts/:id/status', toggleAdminDiscountStatus);
router.delete('/discounts/:id', deleteAdminDiscount);

// Careers
router.get('/careers/hero', getCareerHeroSection);
router.put('/careers/hero', updateCareerHeroSection);
router.get('/careers', getAdminCareers);
router.post('/careers', createAdminCareer);
router.put('/careers/:id', updateAdminCareer);
router.delete('/careers/:id', deleteAdminCareer);
router.put('/careers/:id/publish', toggleCareerPublish);
router.put('/careers/:id/status', toggleCareerStatus);
router.post('/careers/:careerId/assign-course/:courseId', assignCourseToCareer);
router.delete('/careers/:careerId/remove-course/:courseId', removeCourseFromCareer);

// Opportunities
router.get('/opportunities', getAdminOpportunities);
router.post('/opportunities', createAdminOpportunity);
router.put('/opportunities/:id', updateAdminOpportunity);
router.delete('/opportunities/:id', deleteAdminOpportunity);
router.put('/opportunities/:id/publish', toggleOpportunityPublish);
router.put('/opportunities/:id/status', toggleOpportunityStatus);

// Projects
router.get('/projects/stats', getAdminProjectStats);
router.get('/projects', getAdminProjects);
router.get('/projects/:id', getAdminProjectById);
router.post('/projects', createAdminProject);
router.put('/projects/:id', updateAdminProject);
router.delete('/projects/:id', deleteAdminProject);
router.put('/projects/:id/publish', toggleProjectPublish);
router.put('/projects/:id/status', toggleProjectStatus);

// Certificates
router.get('/certificates', getAdminCertificates);
router.get('/certificates/:id/download', downloadAdminCertificate);

// Activity Logs
router.get('/activity', getAdminActivityLogs);

// Settings
router.get('/settings/system', getAdminSystemInfo);
router.get('/settings', getAdminSettings);
router.put('/settings/general', updateAdminGeneralSettings);
router.put('/settings/security/password', updateAdminPassword);
router.post('/settings/email/test', sendAdminTestEmail);
router.put('/settings', updateAdminSettings);

// Social Proof & Hiring Partners
router.get('/social-proof', getSocialProof);
router.put('/social-proof', updateSocialProof);

// Our Mission & Foundation Section
router.get('/mission', getMissionSection);
router.put('/mission', updateMissionSection);
router.get('/mission-section', getMissionSection);
router.put('/mission-section', updateMissionSection);

// Guided Domain -> Stage -> Department -> Course -> Details/Payment Flow (Admin Editable)
router.get('/domain-flow', getDomainFlowConfig);
router.put('/domain-flow', updateDomainFlowConfig);

module.exports = router;
