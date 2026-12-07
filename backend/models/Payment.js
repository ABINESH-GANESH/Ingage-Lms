const { createFirestoreModel } = require('../config/firestoreModel');

const Payment = createFirestoreModel('payments');

module.exports = Payment;
