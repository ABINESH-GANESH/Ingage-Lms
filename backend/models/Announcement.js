const { createFirestoreModel } = require('../config/firestoreModel');

const Announcement = createFirestoreModel('announcements');

module.exports = Announcement;
