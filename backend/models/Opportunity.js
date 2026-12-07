const { createFirestoreModel } = require('../config/firestoreModel');

const Opportunity = createFirestoreModel('opportunities');

module.exports = Opportunity;

