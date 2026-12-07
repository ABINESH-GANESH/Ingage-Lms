const { createFirestoreModel } = require('../config/firestoreModel');

const Project = createFirestoreModel('projects');

module.exports = Project;

