const express = require('express');
const router = express.Router();
const {
  getLessonQuiz,
  submitQuizAnswer,
} = require('../controllers/quizController');
const { protect } = require('../middleware/auth');

router.get('/lesson/:lessonId', protect, getLessonQuiz);
router.post('/:id/attempt', protect, submitQuizAnswer);
router.post('/submit-answer', protect, submitQuizAnswer);

module.exports = router;

