const { createFirestoreModel } = require('../config/firestoreModel');

const Enrollment = createFirestoreModel('enrollments');

module.exports = Enrollment;
