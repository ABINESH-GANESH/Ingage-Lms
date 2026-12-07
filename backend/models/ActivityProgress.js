const { createFirestoreModel } = require('../config/firestoreModel');

const ActivityProgress = createFirestoreModel('activityProgress');

module.exports = ActivityProgress;
