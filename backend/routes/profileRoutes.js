const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  updateCareerGoal,
  updateProfessionalLinks,
  addEducation,
  updateEducation,
  deleteEducation,
  addSkill,
  deleteSkill,
  addProject,
  updateProject,
  deleteProject,
  getCareerCompass,
  getResume,
  uploadResume,
  deleteResume,
} = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/me', protect, getProfile);
router.put('/me', protect, updateProfile);
router.put('/me/full', protect, updateProfile);
router.put('/me/career', protect, updateCareerGoal);
router.put('/me/links', protect, updateProfessionalLinks);

router.post('/me/education', protect, addEducation);
router.put('/me/education/:id', protect, updateEducation);
router.delete('/me/education/:id', protect, deleteEducation);

router.post('/me/skills', protect, addSkill);
router.delete('/me/skills/:id', protect, deleteSkill);

router.post('/me/projects', protect, addProject);
router.put('/me/projects/:id', protect, updateProject);
router.delete('/me/projects/:id', protect, deleteProject);

router.get('/me/career-compass', protect, getCareerCompass);

router.get('/me/resume', protect, getResume);
router.post('/me/resume', protect, upload.single('file'), uploadResume);
router.delete('/me/resume', protect, deleteResume);

module.exports = router;
