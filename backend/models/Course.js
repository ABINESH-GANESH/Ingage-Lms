const { createFirestoreModel } = require('../config/firestoreModel');

const Course = createFirestoreModel('courses');

module.exports = Course;
