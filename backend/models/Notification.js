const { createFirestoreModel } = require('../config/firestoreModel');

const Notification = createFirestoreModel('notifications');

module.exports = Notification;
