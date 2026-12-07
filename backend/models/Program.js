const { createFirestoreModel } = require('../config/firestoreModel');

const Program = createFirestoreModel('programs');

module.exports = Program;
