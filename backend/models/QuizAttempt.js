const { createFirestoreModel } = require('../config/firestoreModel');

const QuizAttempt = createFirestoreModel('quizAttempts');

module.exports = QuizAttempt;
