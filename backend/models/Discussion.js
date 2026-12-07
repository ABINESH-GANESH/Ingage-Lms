const { createFirestoreModel } = require('../config/firestoreModel');

const Discussion = createFirestoreModel('discussions');

module.exports = Discussion;
