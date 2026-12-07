const { createFirestoreModel } = require('../config/firestoreModel');

const LearningActivity = createFirestoreModel('learningActivities');

module.exports = LearningActivity;
