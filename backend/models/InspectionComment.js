const { createFirestoreModel } = require('../config/firestoreModel');

const InspectionComment = createFirestoreModel('inspectionComments');

module.exports = InspectionComment;

