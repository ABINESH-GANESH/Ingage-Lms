const express = require('express');
const router = express.Router();
const {
  getOpportunities,
  getOpportunityStats,
  getMyApplications,
  getSavedOpportunities,
  applyOpportunity,
  saveOpportunity,
  unsaveOpportunity,
} = require('../controllers/opportunityController');
const { protect } = require('../middleware/auth');

router.get('/', getOpportunities);
router.get('/stats', getOpportunityStats);
router.get('/my-applications', protect, getMyApplications);
router.get('/saved', protect, getSavedOpportunities);
router.post('/:id/apply', protect, applyOpportunity);
router.post('/:id/save', protect, saveOpportunity);
router.delete('/:id/save', protect, unsaveOpportunity);

module.exports = router;

