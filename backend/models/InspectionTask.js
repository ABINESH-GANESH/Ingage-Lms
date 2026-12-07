const { createFirestoreModel } = require('../config/firestoreModel');

const InspectionTask = createFirestoreModel('inspectionTasks');

module.exports = InspectionTask;

