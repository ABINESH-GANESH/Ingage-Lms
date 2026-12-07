const express = require('express');
const router = express.Router();
const {
  chatWithAi,
  summarizeContent,
  generateQuiz,
  explainQuiz,
} = require('../controllers/aiController');

// AI Assistant chat endpoint (supports SSE stream & standard JSON)
router.post('/chat', chatWithAi);

// AI Document & Lesson Summarizer
router.post('/summarize', summarizeContent);

// AI Quiz Question Generator (for Admins / Teachers)
router.post('/generate-quiz', generateQuiz);

// AI Quiz Pedagogical Explainer
router.post('/explain-quiz', explainQuiz);

module.exports = router;
