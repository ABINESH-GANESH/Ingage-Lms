const express = require('express');
const router = express.Router();
const {
  getMyCertificates,
  getCertificateById,
  getCourseCertificate,
  generateCertificate,
  verifyCertificate,
} = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');

router.get('/my-certificates', protect, getMyCertificates);
router.get('/my', protect, getMyCertificates);
router.get('/course/:courseId', protect, getCourseCertificate);
router.post('/generate', protect, generateCertificate);
router.post('/generate/:courseId', protect, generateCertificate);
router.post('/claim/:courseId', protect, generateCertificate);
router.get('/verify/:certificateId', verifyCertificate);
router.get('/verify', verifyCertificate);
router.get('/:id', protect, getCertificateById);

module.exports = router;
