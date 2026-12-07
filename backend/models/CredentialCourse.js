const { createFirestoreModel } = require('../config/firestoreModel');

const CredentialCourse = createFirestoreModel('credentialCourses');

module.exports = CredentialCourse;

