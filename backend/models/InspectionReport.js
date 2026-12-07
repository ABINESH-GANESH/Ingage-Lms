const { createFirestoreModel } = require('../config/firestoreModel');

const InspectionReport = createFirestoreModel('inspectionReports');

module.exports = InspectionReport;

