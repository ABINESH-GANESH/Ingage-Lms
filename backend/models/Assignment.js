const { createFirestoreModel } = require('../config/firestoreModel');

const Assignment = createFirestoreModel('assignments');

module.exports = Assignment;
