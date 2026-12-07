const express = require('express');
const router = express.Router();
const {
  getCourseDiscussions,
  createDiscussion,
  replyDiscussion,
} = require('../controllers/discussionController');
const { protect } = require('../middleware/auth');

router.get('/course/:courseId', getCourseDiscussions);
router.post('/', protect, createDiscussion);
router.post('/:id/reply', protect, replyDiscussion);

module.exports = router;

