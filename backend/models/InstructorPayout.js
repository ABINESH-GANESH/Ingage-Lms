const { createFirestoreModel } = require('../config/firestoreModel');

const InstructorPayout = createFirestoreModel('instructorPayouts');

module.exports = InstructorPayout;
