const { createFirestoreModel } = require('../config/firestoreModel');

const Activity = createFirestoreModel('activities');

module.exports = Activity;

