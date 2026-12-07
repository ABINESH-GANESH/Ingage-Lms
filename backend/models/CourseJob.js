const { createFirestoreModel } = require('../config/firestoreModel');

const CourseJob = createFirestoreModel('course_jobs');

module.exports = CourseJob;
