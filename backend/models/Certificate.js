const { createFirestoreModel } = require('../config/firestoreModel');

const Certificate = createFirestoreModel('certificates');

module.exports = Certificate;
