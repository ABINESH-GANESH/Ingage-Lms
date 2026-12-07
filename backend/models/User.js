const { createFirestoreModel } = require('../config/firestoreModel');

const User = createFirestoreModel('users');

module.exports = User;
