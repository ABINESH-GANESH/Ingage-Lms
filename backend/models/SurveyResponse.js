const { createFirestoreModel } = require('../config/firestoreModel');

const SurveyResponse = createFirestoreModel('surveyResponses');

module.exports = SurveyResponse;

