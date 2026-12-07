const { createFirestoreModel } = require('../config/firestoreModel');

const UsernameMapping = createFirestoreModel('usernameMappings');

module.exports = UsernameMapping;

