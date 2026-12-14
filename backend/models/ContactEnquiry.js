const { createFirestoreModel } = require('../config/firestoreModel');

const ContactEnquiry = createFirestoreModel('contact_enquiries');

module.exports = ContactEnquiry;
