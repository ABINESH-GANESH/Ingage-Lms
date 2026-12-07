const { createFirestoreModel } = require('../config/firestoreModel');

const ActivityLog = createFirestoreModel('activityLogs');

module.exports = ActivityLog;

