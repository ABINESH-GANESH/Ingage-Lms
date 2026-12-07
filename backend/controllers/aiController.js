const {
  buildSystemPrompt,
  callChatCompletion,
  streamChatCompletion,
  generateSummary,
  generateQuizQuestions,
  explainQuizOption,
  AI_MODEL,
} = require('../services/aiService');

// @desc    Chat with InGage AI Tutor (supports streaming and non-streaming)
// @route   POST /api/ai/chat
// @access  Public / Authenticated
exports.chatWithAi = async (req, res, next) => {
  try {
    const { messages = [], context = {}, stream = false } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Messages array is required' });
    }

    const hasImage = messages.some((m) => Boolean(m.image || (Array.isArray(m.content) && m.content.some((c) => c.type === 'image_url'))));

    const systemPrompt = buildSystemPrompt({
      ...context,
      studentName: req.user?.name || req.user?.fullName || context.studentName || 'Student',
    }, hasImage);

    const formattedMessages = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => {
        if (m.role === 'user' && m.image) {
          const textContent = typeof m.content === 'string' && m.content.trim() ? m.content : 'Please analyze this screenshot/image and explain or clarify the doubts shown.';
          return {
            role: 'user',
            content: [
              { type: 'text', text: textContent },
              { type: 'image_url', image_url: { url: m.image } },
            ],
          };
        }
        return m;
      });

    const finalMessages = [
      { role: 'system', content: systemPrompt },
      ...formattedMessages,
    ];

    const modelToUse = hasImage ? (process.env.AI_VISION_MODEL || 'qwen/qwen3.8-27b') : (process.env.AI_MODEL || 'openai/gpt-oss-120b');
    const shouldStream = stream === true || req.query.stream === 'true';

    if (shouldStream) {
      return await streamChatCompletion(finalMessages, res, { model: modelToUse });
    }

    const reply = await callChatCompletion(finalMessages, { model: modelToUse });
    res.status(200).json({
      success: true,
      model: 'InGage AI',
      message: reply,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate executive summary for lesson / document content
// @route   POST /api/ai/summarize
// @access  Public / Authenticated
exports.summarizeContent = async (req, res, next) => {
  try {
    const { content = '', context = {} } = req.body;

    if (!content && !context.lessonDescription) {
      return res.status(400).json({ success: false, message: 'Content or description is required for summary' });
    }

    const summary = await generateSummary(content, context);
    res.status(200).json({
      success: true,
      model: 'InGage AI',
      summary,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Auto-generate multiple choice quiz questions
// @route   POST /api/ai/generate-quiz
// @access  Private (Admin / Instructor)
exports.generateQuiz = async (req, res, next) => {
  try {
    const { content = '', count = 5, context = {} } = req.body;

    if (!content && !context.lessonDescription) {
      return res.status(400).json({ success: false, message: 'Content is required to generate quiz questions' });
    }

    const questionCount = Math.min(Math.max(Number(count) || 5, 1), 10);
    const questions = await generateQuizQuestions(content, questionCount, context);

    res.status(200).json({
      success: true,
      model: 'InGage AI',
      count: questions.length,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Explain why a quiz option is correct or incorrect
// @route   POST /api/ai/explain-quiz
// @access  Public / Authenticated
exports.explainQuiz = async (req, res, next) => {
  try {
    const {
      question,
      selectedOptionText,
      correctOptionText,
      isCorrect,
      context = {},
    } = req.body;

    if (!question || !selectedOptionText || !correctOptionText) {
      return res.status(400).json({
        success: false,
        message: 'question, selectedOptionText, and correctOptionText are required',
      });
    }

    const explanation = await explainQuizOption(
      question,
      selectedOptionText,
      correctOptionText,
      Boolean(isCorrect),
      context
    );

    res.status(200).json({
      success: true,
      model: 'InGage AI',
      explanation,
    });
  } catch (error) {
    next(error);
  }
};
