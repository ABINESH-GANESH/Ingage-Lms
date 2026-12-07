const { createFirestoreModel } = require('../config/firestoreModel');

const Quiz = createFirestoreModel('quizzes');

module.exports = Quiz;
