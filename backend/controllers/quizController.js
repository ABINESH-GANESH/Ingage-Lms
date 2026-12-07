const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const User = require('../models/User');

// @desc    Get quiz and its questions for a lesson (correct answers hidden)
// @route   GET /api/courses/:courseId/lessons/:lessonId/quiz (or /api/quizzes/lesson/:lessonId)
// @access  Private
exports.getLessonQuiz = async (req, res, next) => {
  try {
    const { lessonId, courseId } = req.params;

    let quiz = await Quiz.findOne({ lesson: lessonId, isActive: true });
    if (!quiz && courseId) {
      quiz = await Quiz.findOne({ course: courseId, isActive: true });
    }

    if (!quiz) {
      return res.status(200).json({
        success: true,
        quiz: null,
        questions: [],
        data: [], // For frontend array compatibility
      });
    }

    // Retrieve questions - correctOptionIndex is excluded by schema default
    const questions = await QuizQuestion.find({ quiz: quiz._id })
      .select('-correctOptionIndex')
      .sort({ order: 1 });

    const formattedQuestions = questions.map((q) => ({
      id: q._id,
      _id: q._id,
      quizId: quiz._id,
      lessonId: quiz.lesson,
      questionText: q.questionText,
      type: q.type,
      options: q.options.map((opt) => opt.text),
      displayOrder: q.order,
      marks: q.marks,
    }));

    res.status(200).json({
      success: true,
      quiz: {
        id: quiz._id,
        title: quiz.title,
        durationMinutes: quiz.durationMinutes,
        passPercentage: quiz.passPercentage,
        totalMarks: quiz.totalMarks,
        questionsCount: questions.length,
      },
      questions: formattedQuestions,
      data: formattedQuestions, // Array of QuizQuestion directly for frontend
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit single quiz answer or entire quiz
// @route   POST /api/quizzes/:id/attempt
// @access  Private (Student)
exports.submitQuizAnswer = async (req, res, next) => {
  try {
    const { questionId, selectedOptionIndex, answers } = req.body;
    const studentId = req.user._id;

    // Support single question answer submission (used by frontend Learning Player)
    if (questionId !== undefined && selectedOptionIndex !== undefined) {
      const question = await QuizQuestion.findById(questionId).select('+correctOptionIndex');
      if (!question) {
        return res.status(404).json({ success: false, message: 'Question not found' });
      }

      const isCorrect = question.correctOptionIndex === Number(selectedOptionIndex);

      if (isCorrect) {
        await User.findByIdAndUpdate(studentId, { $inc: { xp: 10 } });
      }

      return res.status(200).json({
        success: true,
        correct: isCorrect,
        correctOptionIndex: question.correctOptionIndex,
        explanation: question.explanation || (isCorrect ? 'Well done!' : 'Incorrect option selected.'),
        quizCompleted: true,
        totalQuestions: 1,
        answeredQuestions: 1,
        message: isCorrect ? 'Correct answer! +10 XP awarded.' : 'Incorrect option selected.',
      });
    }

    // Full quiz attempt evaluation
    const quizId = req.params.id;
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    const allQuestions = await QuizQuestion.find({ quiz: quizId }).select('+correctOptionIndex');

    let totalMarksAwarded = 0;
    let totalPossible = 0;
    const evaluatedAnswers = [];

    allQuestions.forEach((q) => {
      totalPossible += q.marks || 10;
      const userAns = answers?.find(
        (a) => a.questionId?.toString() === q._id.toString()
      );

      const isCorrect = userAns && Number(userAns.selectedOptionIndex) === q.correctOptionIndex;
      const marks = isCorrect ? q.marks || 10 : 0;
      totalMarksAwarded += marks;

      evaluatedAnswers.push({
        question: q._id,
        selectedOptionIndex: userAns ? Number(userAns.selectedOptionIndex) : null,
        isCorrect,
        marksAwarded: marks,
      });
    });

    const percentage = totalPossible > 0 ? Math.round((totalMarksAwarded / totalPossible) * 100) : 0;
    const passed = percentage >= (quiz.passPercentage || 70);

    const previousAttempts = await QuizAttempt.countDocuments({
      quiz: quizId,
      student: studentId,
    });

    const attempt = await QuizAttempt.create({
      quiz: quizId,
      student: studentId,
      course: quiz.course,
      answers: evaluatedAnswers,
      score: totalMarksAwarded,
      totalPossibleMarks: totalPossible,
      percentage,
      passed,
      attemptNumber: previousAttempts + 1,
      completedAt: new Date(),
    });

    // Award XP if passed
    let awardedXp = 0;
    if (passed && previousAttempts === 0) {
      awardedXp = 50;
      await User.findByIdAndUpdate(studentId, { $inc: { xp: awardedXp } });
    }

    res.status(200).json({
      success: true,
      passed,
      score: totalMarksAwarded,
      totalPossibleMarks: totalPossible,
      percentage,
      passPercentage: quiz.passPercentage,
      awardedXp,
      attemptId: attempt._id,
    });
  } catch (error) {
    next(error);
  }
};

