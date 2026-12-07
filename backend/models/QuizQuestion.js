const { createFirestoreModel } = require('../config/firestoreModel');

const QuizQuestion = createFirestoreModel('quizQuestions');

module.exports = QuizQuestion;
