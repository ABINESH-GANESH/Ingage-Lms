const { createFirestoreModel } = require('../config/firestoreModel');

const Career = createFirestoreModel('careers');

module.exports = Career;

