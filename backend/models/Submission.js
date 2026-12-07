const { createFirestoreModel } = require('../config/firestoreModel');

const Submission = createFirestoreModel('submissions');

module.exports = Submission;
