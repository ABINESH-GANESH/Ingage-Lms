const express = require('express');
const router = express.Router();
const {
  getPrograms,
  getProgram,
  createProgram,
} = require('../controllers/programController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getPrograms);
router.get('/:idOrSlug', getProgram);
router.post('/', protect, authorize('admin'), createProgram);

module.exports = router;

